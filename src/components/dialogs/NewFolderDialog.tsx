import { useEffect, useState } from "react";
import Modal from "@/components/ui/Modal";
import { FolderPlus } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "@/store/toastStore";
import type { FolderNode } from "@shared/types";

interface Props {
  open: boolean;
  onClose: () => void;
  parentId: string | null;
  onCreated: (folder: FolderNode) => void;
}

export default function NewFolderDialog({ open, onClose, parentId, onCreated }: Props) {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) setName("");
  }, [open]);

  const submit = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setLoading(true);
    try {
      const folder = await api.folders.create(trimmed, parentId);
      toast.success(`已创建文件夹「${folder.name}」`);
      onCreated(folder);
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
      title="新建文件夹"
      subtitle="在当前目录下创建子文件夹"
      icon={<FolderPlus className="h-4 w-4" />}
      size="sm"
      footer={
        <>
          <button className="btn-ghost" onClick={onClose}>
            取消
          </button>
          <button className="btn-gold" onClick={submit} disabled={loading || !name.trim()}>
            {loading ? "创建中…" : "创建"}
          </button>
        </>
      }
    >
      <label className="mb-1.5 block text-[12px] text-vault-muted">文件夹名称</label>
      <input
        autoFocus
        className="input"
        placeholder="例如：项目资料"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit();
        }}
      />
    </Modal>
  );
}
