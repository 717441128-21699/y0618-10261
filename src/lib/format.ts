export function formatBytes(bytes: number, digits = 1): string {
  if (!bytes || bytes < 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB", "PB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const v = bytes / Math.pow(1024, i);
  return `${i === 0 ? v : v.toFixed(digits)} ${units[i]}`;
}

export function formatNumber(n: number): string {
  return n.toLocaleString("zh-CN");
}

const dt = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function formatDateTime(s: string | null | undefined): string {
  if (!s) return "—";
  const d = new Date(s.includes("T") || s.endsWith("Z") ? s : s + "Z");
  if (isNaN(d.getTime())) return s;
  return dt.format(d);
}

export function formatDate(s: string | null | undefined): string {
  if (!s) return "—";
  const d = new Date(s.includes("T") || s.endsWith("Z") ? s : s + "Z");
  if (isNaN(d.getTime())) return s;
  return d.toLocaleDateString("zh-CN");
}

export function relativeTime(s: string | null | undefined): string {
  if (!s) return "—";
  const d = new Date(s.includes("T") || s.endsWith("Z") ? s : s + "Z");
  if (isNaN(d.getTime())) return s;
  const diff = d.getTime() - Date.now();
  const abs = Math.abs(diff);
  const past = diff < 0;
  const min = 60 * 1000;
  const hr = 60 * min;
  const day = 24 * hr;
  let val: string;
  if (abs < min) val = "刚刚";
  else if (abs < hr) val = `${Math.floor(abs / min)} 分钟`;
  else if (abs < day) val = `${Math.floor(abs / hr)} 小时`;
  else if (abs < 30 * day) val = `${Math.floor(abs / day)} 天`;
  else return formatDate(s);
  return past ? `${val}前` : `${val}后`;
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return `${m}m ${s % 60}s`;
}

export function actionLabel(action: string): string {
  const map: Record<string, string> = {
    upload: "上传",
    instant_upload: "秒传",
    share: "分享",
    download: "下载",
    preview: "预览",
    move: "移动",
    rename: "重命名",
    delete: "删除",
    create_folder: "新建文件夹",
  };
  return map[action] ?? action;
}

export function actionColor(action: string): string {
  switch (action) {
    case "upload":
    case "instant_upload":
      return "text-gold";
    case "share":
      return "text-azure";
    case "download":
    case "preview":
      return "text-jade";
    case "delete":
      return "text-coral";
    default:
      return "text-vault-text";
  }
}
