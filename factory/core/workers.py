import requests
import time
import threading
from core.config import API_BASE_URL
from core.logger import logger

try:
    import ndef
    from smartcard.System import readers
    from smartcard.Exceptions import NoCardException, CardConnectionException
    HAS_NFC = True
except ImportError:
    HAS_NFC = False


def _build_ndef_tlv(url: str) -> bytes:
    """Build Type-2 Tag (NTAG213/215/216) NDEF TLV payload padded to 4-byte pages."""
    record = ndef.UriRecord(url)
    ndef_bytes = b"".join(ndef.message_encoder([record]))
    length = len(ndef_bytes)
    if length < 255:
        tlv = bytes([0x03, length]) + ndef_bytes + bytes([0xFE])
    else:
        tlv = bytes([0x03, 0xFF, (length >> 8) & 0xFF, length & 0xFF]) + ndef_bytes + bytes([0xFE])

    rem = len(tlv) % 4
    if rem:
        tlv += b"\x00" * (4 - rem)
    return tlv


def _write_url_to_connection(conn, url: str):
    """Write NDEF URI starting at page 4 with retry on transient SW=6300."""
    payload = _build_ndef_tlv(url)
    page = 4
    for i in range(0, len(payload), 4):
        chunk = list(payload[i : i + 4])
        apdu = [0xFF, 0xD6, 0x00, page, 0x04] + chunk
        for attempt in range(3):
            _, sw1, sw2 = conn.transmit(apdu)
            if sw1 == 0x90 and sw2 == 0x00:
                break
            if attempt < 2:
                time.sleep(0.05)
            else:
                raise Exception(f"Write failed at page {page} (SW={sw1:02X}{sw2:02X})")
        page += 1


def _get_tag_uid(conn) -> str:
    """Read hardware UID of the NFC tag via ACR122U Get Data APDU."""
    data, sw1, sw2 = conn.transmit([0xFF, 0xCA, 0x00, 0x00, 0x00])
    if sw1 == 0x90 and sw2 == 0x00:
        return bytes(data).hex().upper()
    return ""


def _tag_has_existing_data(conn) -> bool:
    """Check page 4 for an existing non-empty NDEF record."""
    data, sw1, sw2 = conn.transmit([0xFF, 0xB0, 0x00, 0x04, 0x04])
    if sw1 == 0x90 and sw2 == 0x00 and len(data) >= 4:
        # Blank: [00, 00, 00, 00] or [03, 00, FE, 00]
        # Erased by NFC Tools (Empty NDEF record): [03, 03, D0, 00]
        if data[0] == 0x03 and data[1] > 0x00:
            if data[1] == 0x03 and data[2] == 0xD0 and data[3] == 0x00:
                return False
            return True
    return False


class ApiWorker(threading.Thread):
    def __init__(self, endpoint, method="GET", data=None, token=None, on_success=None, on_error=None):
        super().__init__()
        self.endpoint = endpoint
        self.method = method
        self.data = data
        self.token = token
        self.on_success = on_success
        self.on_error = on_error
        self.daemon = True

    def run(self):
        url = f"{API_BASE_URL}{self.endpoint}"
        headers = {}
        if self.token:
            headers["Authorization"] = f"Bearer {self.token}"
        try:
            if self.method == "POST":
                res = requests.post(url, data=self.data, headers=headers)
            elif self.method == "GET":
                res = requests.get(url, headers=headers)
            elif self.method == "PATCH":
                res = requests.patch(url, headers=headers)
            res.raise_for_status()
            if self.on_success:
                self.on_success(res.json())
        except requests.exceptions.RequestException as e:
            msg = str(e)
            if hasattr(e, "response") and e.response is not None:
                try:
                    msg = e.response.json().get("detail", str(e))
                except ValueError:
                    pass
            if self.on_error:
                self.on_error(msg)


class HardwareCheckWorker(threading.Thread):
    def __init__(self, on_status=None):
        super().__init__()
        self.on_status = on_status
        self.daemon = True

    def run(self):
        if not HAS_NFC:
            if self.on_status:
                self.on_status(False, "pyscard Missing")
            return

        try:
            r_list = readers()
            if r_list:
                if self.on_status:
                    self.on_status(True, "ACR122U Connected")
            else:
                if self.on_status:
                    self.on_status(False, "Reader Disconnected")
        except Exception as e:
            logger.error(f"NFC HardwareCheck Error: {e}")
            if self.on_status:
                self.on_status(False, "Hardware Error")


class BatchNfcWriterWorker(threading.Thread):
    """Auto-sequential writer with duplicate protection & mid-write retry."""

    def __init__(self, tags_list, on_log=None, on_progress=None, on_tag_done=None, on_finish=None):
        super().__init__()
        self.tags_list = tags_list
        self.on_log = on_log
        self.on_progress = on_progress
        self.on_tag_done = on_tag_done
        self.on_finish = on_finish
        self.stop_requested = False
        self.batch_written_uids = set()
        self.daemon = True

    def stop(self):
        self.stop_requested = True

    def _wait_for_tag_removal(self, reader):
        while not self.stop_requested:
            try:
                check_conn = reader.createConnection()
                check_conn.connect()
                check_conn.disconnect()
                time.sleep(0.2)
            except (NoCardException, CardConnectionException):
                time.sleep(0.2)
                break

    def run(self):
        if not HAS_NFC:
            if self.on_finish:
                self.on_finish(False, "pyscard missing")
            return

        if not self.tags_list:
            if self.on_finish:
                self.on_finish(True, "No tags to write.")
            return

        r_list = readers()
        if not r_list:
            if self.on_finish:
                self.on_finish(False, "Reader Disconnected")
            return

        reader = r_list[0]
        total = len(self.tags_list)
        fatal_error = None

        try:
            for index, tag_item in enumerate(self.tags_list):
                if self.stop_requested or fatal_error:
                    break

                url = tag_item["url"]
                tag_written = False
                retry_uid = None

                while not tag_written and not self.stop_requested:
                    if self.on_log:
                        self.on_log(f"[{index + 1}/{total}] Place a blank tag on reader...")

                    conn = None
                    while not self.stop_requested:
                        try:
                            conn = reader.createConnection()
                            conn.connect()
                            break
                        except (NoCardException, CardConnectionException):
                            time.sleep(0.2)

                    if self.stop_requested:
                        break

                    uid = ""
                    try:
                        uid = _get_tag_uid(conn)

                        if uid and uid in self.batch_written_uids:
                            if self.on_log:
                                self.on_log("⚠ Duplicate tag! Already written in this batch — lift and use a new tag.")
                            conn.disconnect()
                            self._wait_for_tag_removal(reader)
                            continue

                        if (not uid or uid != retry_uid) and _tag_has_existing_data(conn):
                            if self.on_log:
                                self.on_log("⚠ Tag already has data written on it! Lift it and place a blank tag.")
                            conn.disconnect()
                            self._wait_for_tag_removal(reader)
                            continue

                        _write_url_to_connection(conn, url)
                        if uid:
                            self.batch_written_uids.add(uid)

                        tag_written = True
                        retry_uid = None
                        if self.on_log:
                            self.on_log(f"✔ Written OK [{index + 1}/{total}] — Lift tag now.")
                        if self.on_progress:
                            self.on_progress(int(((index + 1) / total) * 100))
                        if self.on_tag_done:
                            self.on_tag_done(tag_item, True, "Success")

                    except (CardConnectionException, Exception) as e:
                        err_str = str(e)
                        logger.error(f"Write Failed: {err_str}")
                        if "SW=6300" in err_str or isinstance(e, CardConnectionException):
                            retry_uid = uid or retry_uid
                            if self.on_log:
                                self.on_log("⚠ Write interrupted (tag moved) — lift tag, then hold it steady.")
                            try:
                                conn.disconnect()
                            except Exception:
                                pass
                            self._wait_for_tag_removal(reader)
                            continue
                        fatal_error = err_str
                        if self.on_tag_done:
                            self.on_tag_done(tag_item, False, err_str)
                        break
                    finally:
                        try:
                            conn.disconnect()
                        except Exception:
                            pass

                    self._wait_for_tag_removal(reader)
                    if self.on_log and not self.stop_requested:
                        self.on_log("Tag lifted. Ready for next...")

            if self.on_finish:
                if fatal_error:
                    self.on_finish(False, fatal_error)
                elif self.stop_requested:
                    self.on_finish(False, "Stopped")
                else:
                    self.on_finish(True, "Batch completed")
        except Exception as e:
            logger.error(f"Batch PC/SC Error: {e}")
            if self.on_finish:
                self.on_finish(False, str(e))