import { useMemo, useState } from "react";
import Modal from "@/components/ui/Modal";
import { FolderInput, Folder as FolderIcon, Check, HardDrive } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "@/store/toastStore";
import { useUploadStore } from "@/store/uploadStore";
import { cn } from "@/lib/utils";
import type { FolderNode } from "@shared/types";
import type { ChildItem } from "@/lib/types";

interface Props {
  item: ChildItem | null;
  tree: FolderNode[];
  onClose: () => void;
}

function collectDescendants(nodes: FolderNode[], id: string): Set<string> {
  const set = new Set<string>([id]);
  function walk(list: FolderNode[]) {
    for (const n of list) {
      if (n.id === id) {
        const add = (children: FolderNode[]) => {
          for (const c of children) {
            set.add(c.id);
            if (c.children?.length) add(c.children);
          }
        };
        if (n.children?.length) add(n.children);
        return true;
      }
      if (n.children?.length && walk(n.children)) return true;
    }
    return false;
  }
  walk(nodes);
  return set;
}

function PickerRow({
  node,
  depth,
  selected,
  disabled,
  onSelect,
}: {
  node: FolderNode;
  depth: number;
  selected: string | null;
  disabled: Set<string>;
  onSelect: (id: string) => void;
}) {
  const isDisabled = disabled.has(node.id);
  const isSelected = selected === node.id;
  return (
    <>
      <button
        disabled={isDisabled}
        onClick={() => onSelect(node.id)}
        className={cn(
          "flex w-full items-center gap-2 rounded-lg py-1.5 pr-2 text-left text-[13px] transition",
          isDisabled
            ? "cursor-not-allowed opacity-35"
            : isSelected
              ? "bg-gold/10 text-gold"
              : "text-vault-muted hover:bg-vault-raised hover:text-vault-text",
        )}
        style={{ paddingLeft: 8 + depth * 16 }}
      >
        <span
          className={cn(
            "grid h-4 w-4 shrink-0 place-items-center rounded-full border",
            isSelected ? "border-gold bg-gold text-black" : "border-vault-border-hi",
          )}
        >
          {isSelected && <Check className="h-3 w-3" />}
        </span>
        <FolderIcon className={cn("h-4 w-4 shrink-0", isSelected ? "text-gold" : "text-gold/60")} />
        <span className="truncate">{node.name}</span>
      </button>
      {node.children?.map((c) => (
        <PickerRow
          key={c.id}
          node={c}
          depth={depth + 1}
          selected={selected}
          disabled={disabled}
          onSelect={onSelect}
        />
      ))}
    </>
  );
}

export default function MoveDialog({ item, tree, onClose }: Props) {
  const [selected, setSelected] = useState<string | null>(item?.type === "file" ? null : null);
  const [loading, setLoading] = useState(false);
  const notifyChanged = useUploadStore((s) => s.notifyChanged);

  const disabled = useMemo(
    () => (item?.type === "folder" && item.id ? collectDescendants(tree, item.id) : new Set<string>()),
    [item, tree],
  );

  const open = !!item;
  const currentParent = item
    ? item.type === "folder"
      ? null
      : null
    : null;

  const submit = async () => {
    if (!item) return;
    const target = selected;
    if (target === null && item.type === "folder") {
      // moving to root is allowed
    }
    setLoading(true);
    try {
      await api.items.move(item.id, item.type, target);
      toast.success("已移动到目标文件夹");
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
      title="移动到"
      subtitle={item ? `选择「${item.name}」的目标位置` : undefined}
      icon={<FolderInput className="h-4 w-4" />}
      size="md"
      footer={
        <>
          <button className="btn-ghost" onClick={onClose}>
            取消
          </button>
          <button className="btn-gold" onClick={submit} disabled={loading}>
            {loading ? "移动中…" : "移动到此处"}
          </button>
        </>
      }
    >
      <div className="scrollbar-thin max-h-[320px] overflow-y-auto rounded-lg border border-vault-border bg-vault-base/40 p-2">
        <button
          onClick={() => setSelected(null)}
          className={cn(
            "flex w-full items-center gap-2 rounded-lg py-1.5 px-2 text-left text-[13px] transition",
            selected === null ? "bg-gold/10 text-gold" : "text-vault-muted hover:bg-vault-raised hover:text-vault-text",
          )}
        >
          <span
            className={cn(
              "grid h-4 w-4 shrink-0 place-items-center rounded-full border",
              selected === null ? "border-gold bg-gold text-black" : "border-vault-border-hi",
            )}
          >
            {selected === null && <Check className="h-3 w-3" />}
          </span>
          <HardDrive className={cn("h-4 w-4 shrink-0", selected === null ? "text-gold" : "text-gold/60")} />
          <span>全部文件（根目录）</span>
        </button>
        {tree.map((node) => (
          <PickerRow
            key={node.id}
            node={node}
            depth={0}
            selected={selected}
            disabled={disabled}
            onSelect={setSelected}
          />
        ))}
      </div>
      {currentParent !== undefined && item?.type === "folder" && (
        <p className="mt-2 text-[11px] text-vault-faint">不能将文件夹移动到自身或其子目录下。</p>
      )}
    </Modal>
  );
}
