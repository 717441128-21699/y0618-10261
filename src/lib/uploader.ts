import SparkMD5 from "spark-md5";
import { api } from "@/lib/api";

export const CHUNK_SIZE = 5 * 1024 * 1024;
export const CONCURRENCY = 3;
const MAX_RETRY = 3;

export type UploadPhase = "hashing" | "uploading" | "merging" | "done";

export interface UploadProgress {
  phase: UploadPhase;
  hashedRatio: number;
  uploadedChunks: number;
  totalChunks: number;
  message: string;
}

export interface UploadResult {
  fileId: string;
  instant: boolean;
}

export async function computeMd5(
  file: File,
  onProgress: (ratio: number) => void,
  isCancelled: () => boolean,
): Promise<string> {
  const spark = new SparkMD5.ArrayBuffer();
  const size = file.size;
  let cursor = 0;
  const step = Math.min(CHUNK_SIZE, 4 * 1024 * 1024);
  while (cursor < size) {
    if (isCancelled()) throw new Error("已取消");
    const end = Math.min(cursor + step, size);
    const buf = await file.slice(cursor, end).arrayBuffer();
    spark.append(buf);
    cursor = end;
    onProgress(cursor / size);
    await new Promise((r) => setTimeout(r, 0));
  }
  return spark.end();
}

export async function uploadFile(
  file: File,
  parentId: string | null,
  onProgress: (p: UploadProgress) => void,
  isCancelled: () => boolean,
): Promise<UploadResult> {
  const md5 = await computeMd5(
    file,
    (r) =>
      onProgress({
        phase: "hashing",
        hashedRatio: r,
        uploadedChunks: 0,
        totalChunks: 0,
        message: "计算文件指纹…",
      }),
    isCancelled,
  );
  if (isCancelled()) throw new Error("已取消");

  const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));

  onProgress({
    phase: "uploading",
    hashedRatio: 1,
    uploadedChunks: 0,
    totalChunks,
    message: "校验秒传状态…",
  });
  const check = await api.upload.check({
    md5,
    fileName: file.name,
    size: file.size,
    parentId,
    chunkSize: CHUNK_SIZE,
    totalChunks,
  });
  if (isCancelled()) throw new Error("已取消");

  if (check.instant) {
    onProgress({
      phase: "done",
      hashedRatio: 1,
      uploadedChunks: totalChunks,
      totalChunks,
      message: "秒传成功，服务端已存在相同文件",
    });
    return { fileId: check.fileId!, instant: true };
  }

  const taskId = check.taskId;
  const done = new Set<number>(check.uploadedChunks);
  const pending: number[] = [];
  for (let i = 0; i < totalChunks; i++) if (!done.has(i)) pending.push(i);

  onProgress({
    phase: "uploading",
    hashedRatio: 1,
    uploadedChunks: done.size,
    totalChunks,
    message: `开始上传分片（已完成 ${done.size}/${totalChunks}）`,
  });

  let cursor = 0;
  async function worker(): Promise<void> {
    while (cursor < pending.length) {
      if (isCancelled()) return;
      const idx = pending[cursor++];
      const start = idx * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, file.size);
      const blob = file.slice(start, end);
      let attempt = 0;
      while (attempt < MAX_RETRY) {
        if (isCancelled()) return;
        try {
          await api.upload.chunk(taskId, idx, blob);
          done.add(idx);
          onProgress({
            phase: "uploading",
            hashedRatio: 1,
            uploadedChunks: done.size,
            totalChunks,
            message: `上传分片 ${done.size}/${totalChunks}`,
          });
          break;
        } catch (e) {
          attempt++;
          if (attempt >= MAX_RETRY) throw e;
          await new Promise((r) => setTimeout(r, 600 * attempt));
        }
      }
    }
  }
  const pool = Array.from(
    { length: Math.min(CONCURRENCY, Math.max(1, pending.length)) },
    () => worker(),
  );
  await Promise.all(pool);
  if (isCancelled()) throw new Error("已取消");

  onProgress({
    phase: "merging",
    hashedRatio: 1,
    uploadedChunks: totalChunks,
    totalChunks,
    message: "服务端正在合并分片…",
  });
  const res = await api.upload.merge(taskId);

  onProgress({
    phase: "done",
    hashedRatio: 1,
    uploadedChunks: totalChunks,
    totalChunks,
    message: "上传完成",
  });
  return { fileId: res.fileId, instant: res.instant };
}
