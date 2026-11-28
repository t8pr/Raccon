from io import BytesIO
from unittest.mock import Mock

import pytest
from fastapi import HTTPException, UploadFile
from PIL import Image
from starlette.datastructures import Headers

from services.storage_service import MAX_FILE_SIZE, MAX_IMAGE_DIMENSION, StorageService


@pytest.fixture
def storage(monkeypatch):
    client = Mock()
    monkeypatch.setattr("services.storage_service.boto3.client", lambda *args, **kwargs: client)
    return StorageService()


def png_bytes(width=1):
    buffer = BytesIO()
    Image.new("RGB", (width, 1)).save(buffer, format="PNG")
    return buffer.getvalue()


@pytest.mark.parametrize("content_type, data, message", [
    ("text/plain", b"text", "Invalid file type"),
    ("image/png", b"0" * (MAX_FILE_SIZE + 1), "File is too large"),
    ("image/png", b"not an image", "Invalid or corrupted"),
    ("image/png", png_bytes(MAX_IMAGE_DIMENSION + 1), "Image dimensions are too large"),
])
def test_upload_rejects_invalid_images_before_writing_to_storage(storage, content_type, data, message):
    file = UploadFile(BytesIO(data), filename="test.png", headers=Headers({"content-type": content_type}))
    with pytest.raises(HTTPException) as exc:
        storage.upload_image(file)
    assert exc.value.status_code == 400
    assert message in exc.value.detail
    storage.s3_client.upload_fileobj.assert_not_called()
