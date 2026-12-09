import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Check, Copy, Download, Minus, Plus, X } from "lucide-react";
import { Dialog } from "radix-ui";
import Button from "../../../shared/ui/Button/Button";
import InlineMessage from "../../../shared/ui/InlineMessage/InlineMessage";
import overlayStyles from "../../../shared/ui/ConfirmDialog/ConfirmDialog.module.css";
import { generateRebuildCodes } from "../api";

const MIN_QTY = 1;
const MAX_QTY = 500;

export default function GenerateRebuildCodesDialog({ open, onClose }) {
  const [quantity, setQuantity] = useState(10);
  const [codesText, setCodesText] = useState("");
  const [copied, setCopied] = useState(false);

  const clampQty = (n) => Math.min(MAX_QTY, Math.max(MIN_QTY, n));

  const mutation = useMutation({
    mutationFn: () => generateRebuildCodes({ quantity, format: "txt" }),
    onSuccess: (txt) => {
      setCodesText(typeof txt === "string" ? txt.trim() : "");
      setCopied(false);
    },
  });

  const codesCount = codesText
    ? codesText.split("\n").filter(Boolean).length
    : 0;

  async function handleCopy() {
    if (!codesText) return;
    await navigator.clipboard.writeText(codesText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleDownload() {
    if (!codesText) return;
    const blob = new Blob([`${codesText}\n`], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rebuild_codes_x${codesCount}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleOpenChange(isOpen) {
    if (!isOpen) {
      setCodesText("");
      setCopied(false);
      mutation.reset();
      onClose();
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={overlayStyles.overlay} />
        <Dialog.Content
          className={overlayStyles.content}
          dir="rtl"
          aria-describedby={undefined}
        >
          <div className="rebuild-dialog__head">
            <Dialog.Title className="rebuild-dialog__title">
                إنشاء أكواد إعادة بناء التجربة
            </Dialog.Title>
            <Dialog.Close className="rebuild-dialog__close" aria-label="إغلاق">
                <X size={18} aria-hidden="true" />
            </Dialog.Close>
            </div>

          {codesText ? (
            <div style={{ display: "grid", gap: "16px", marginTop: "16px" }}>
              <InlineMessage
                type="success"
                message={`تم إنشاء ${codesCount} كود إعادة بناء بنجاح.`}
              />

              <textarea
                className="admin-create__links"
                readOnly
                dir="ltr"
                value={codesText}
                rows={Math.min(12, Math.max(4, codesCount + 1))}
                onFocus={(e) => e.target.select()}
              />

              <div className="admin-create__result-actions">
                <Button type="button" variant="primary" onClick={handleCopy}>
                  {copied ? (
                    <Check size={16} aria-hidden="true" />
                  ) : (
                    <Copy size={16} aria-hidden="true" />
                  )}
                  <span>{copied ? "تم النسخ" : "نسخ الأكواد"}</span>
                </Button>

                <Button type="button" variant="outline" onClick={handleDownload}>
                  <Download size={16} aria-hidden="true" />
                  <span>تحميل ملف .txt</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setCodesText("");
                    mutation.reset();
                  }}
                >
                  توليد دفعة جديدة
                </Button>
              </div>
            </div>
          ) : (
            <form
              style={{ display: "grid", gap: "16px", marginTop: "16px" }}
              onSubmit={(e) => {
                e.preventDefault();
                if (!mutation.isPending) mutation.mutate();
              }}
            >
              <div className="admin-field">
                <label htmlFor="rebuild-qty">
                  عدد الأكواد{" "}
                  <span className="admin-field__hint">من 1 إلى 500</span>
                </label>
                <div className="admin-stepper">
                  <button
                    type="button"
                    onClick={() => setQuantity(clampQty(quantity + 1))}
                    disabled={quantity >= MAX_QTY}
                    aria-label="زيادة"
                  >
                    <Plus size={18} aria-hidden="true" />
                  </button>
                  <input
                    id="rebuild-qty"
                    type="number"
                    inputMode="numeric"
                    min={MIN_QTY}
                    max={MAX_QTY}
                    value={quantity}
                    onChange={(e) =>
                      setQuantity(clampQty(Number(e.target.value) || MIN_QTY))
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity(clampQty(quantity - 1))}
                    disabled={quantity <= MIN_QTY}
                    aria-label="إنقاص"
                  >
                    <Minus size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {mutation.isError && (
                <InlineMessage
                  type="error"
                  message="تعذر إنشاء الأكواد، حاول مرة ثانية."
                />
              )}

              <div className="admin-create__result-actions">
                <Button
                  type="submit"
                  variant="primary"
                  loading={mutation.isPending}
                >
                  إنشاء الأكواد
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleOpenChange(false)}
                >
                  إلغاء
                </Button>
              </div>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}