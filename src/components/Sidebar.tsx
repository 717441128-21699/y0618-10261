import { NavLink } from "react-router-dom";
import {
  FolderTree,
  Share2,
  ScrollText,
  ShieldCheck,
  HardDrive,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  to: string;
  label: string;
  desc: string;
  icon: typeof FolderTree;
}

const NAV: NavItem[] = [
  { to: "/", label: "文件管理", desc: "目录 · 上传 · 预览", icon: FolderTree },
  { to: "/shares", label: "分享中心", desc: "链接 · 过期 · 访问", icon: Share2 },
  { to: "/logs", label: "操作日志", desc: "上传 · 下载 · 审计", icon: ScrollText },
];

export default function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 pt-6 pb-5">
        <div className="relative grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-gold/90 to-gold-hover/70 text-black shadow-glow">
          <ShieldCheck className="h-5 w-5" strokeWidth={2.4} />
        </div>
        <div className="leading-tight">
          <div className="font-display text-[15px] font-semibold tracking-wide text-vault-text">
            Nebula Vault
          </div>
          <div className="text-[11px] text-vault-faint">私有文件云</div>
        </div>
      </div>

      <nav className="mt-2 flex-1 space-y-1 px-3">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 transition-all",
                isActive
                  ? "bg-gold/10 text-gold ring-1 ring-inset ring-gold/30"
                  : "text-vault-muted hover:bg-vault-raised hover:text-vault-text",
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon
                  className={cn(
                    "h-[18px] w-[18px] shrink-0 transition-colors",
                    isActive ? "text-gold" : "text-vault-faint group-hover:text-vault-text",
                  )}
                />
                <div className="min-w-0">
                  <div className="text-sm font-medium">{item.label}</div>
                  <div className="truncate text-[11px] text-vault-faint">{item.desc}</div>
                </div>
                {isActive && (
                  <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-gold" />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="px-4 pb-5 pt-4">
        <div className="vault-raised rounded-xl p-3.5">
          <div className="flex items-center gap-2 text-[11px] font-medium text-vault-muted">
            <HardDrive className="h-3.5 w-3.5 text-jade" />
            本地存储引擎
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-[13px] text-vault-text">SQLite</span>
            <span className="flex items-center gap-1 text-[11px] text-jade">
              <span className="h-1.5 w-1.5 rounded-full bg-jade shadow-[0_0_8px] shadow-jade/60" />
              在线
            </span>
          </div>
          <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-vault-base">
            <div className="h-full w-[28%] rounded-full bg-gradient-to-r from-gold/70 to-gold" />
          </div>
          <div className="mt-1.5 text-[10px] text-vault-faint">分片 · 秒传 · 断点续传 已就绪</div>
        </div>
      </div>
    </div>
  );
}
