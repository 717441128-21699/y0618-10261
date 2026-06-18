import { useEffect, useState } from "react";
import Modal from "@/components/ui/Modal";
import { Pencil } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "@/store/toastStore";
import { useUploadStore } from "@/store/uploadStore";
import type { ChildItem } from "@/lib/types";

interface Props {
  item: ChildItem | null;
  onClose: () => void;
}

export default function RenameDialog({ item, onClose }: Props) {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const notifyChanged = useUploadStore((s) => s.notifyChanged);

  useEffect(() => {
    setName(item?.name ?? "");
  }, [item]);

  const open = !!item;
  const submit = async () => {
    if (!item) return;
    const trimmed = name.trim();
    if (!trimmed || trimmed === item.name) {
      onClose();
      return;
    }
    setLoading(true);
    try {
      await api.items.rename(item.id, item.type, trimmed);
      toast.success(`已重命名为「${trimmed}」`);
      notifyChanged();
      onClose();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="重命名"
      subtitle={item ? `当前名称：${item.name}` : undefined}
      icon={<Pencil className="h-4 w-4" />}
      size="sm"
      footer={
        <>
          <button className="btn-ghost" onClick={onClose}>
            取消
          </button>
          <button className="btn-gold" onClick={submit} disabled={loading || !name.trim()}>
            {loading ? "保存中…" : "保存"}
          </button>
        </>
      }
    >
      <label className="mb-1.5 block text-[12px] text-vault-muted">新名称</label>
      <input
        autoFocus
        className="input"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit();
        }}
      />
    </Modal>
  );
}
