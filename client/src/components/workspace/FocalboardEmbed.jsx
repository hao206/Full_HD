import { ExternalLink, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../ui/Button';

const FOCALBOARD_URL = import.meta.env.VITE_FOCALBOARD_URL || 'http://localhost:8000';

export default function FocalboardEmbed({ project }) {
  const [key, setKey] = useState(0);

  if (!project.focalboardBoardId) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3 bg-background-secondary border border-border rounded-xl">
        <div className="h-12 w-12 rounded-xl bg-surface flex items-center justify-center">
          <RefreshCw size={20} className="text-text-muted" />
        </div>
        <p className="text-text-muted text-sm">Bảng công việc chưa được khởi tạo</p>
        <p className="text-text-muted text-xs">Vui lòng thử tải lại trang</p>
      </div>
    );
  }

  // Handle mock mode
  if (project.focalboardBoardId.startsWith('mock-')) {
    return (
      <div className="flex flex-col items-center justify-center h-[500px] gap-4 bg-background-secondary border border-border rounded-xl px-4 text-center">
        <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center">
          <ExternalLink size={28} className="text-primary" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-text-primary mb-1">Chế độ Mô phỏng (Mock Mode)</h3>
          <p className="text-sm text-text-muted max-w-md mx-auto">
            Hiện tại hệ thống đang chạy ở chế độ Local không có cấu hình PostgreSQL nên chức năng bảng công việc Focalboard đã được giả lập.
          </p>
        </div>
        <div className="mt-4 p-4 rounded-lg bg-surface border border-border text-left w-full max-w-md">
          <p className="text-xs text-text-muted mb-2 font-mono uppercase tracking-wider">Thông tin debug</p>
          <div className="space-y-1 text-sm font-mono">
            <p><span className="text-text-muted">Board ID:</span> <span className="text-primary">{project.focalboardBoardId}</span></p>
            <p><span className="text-text-muted">Trạng thái:</span> <span className="text-success">Đã liên kết (Giả lập)</span></p>
          </div>
        </div>
      </div>
    );
  }

  const boardUrl = `${FOCALBOARD_URL}/boards/team/${project.focalboardBoardId}`;

  return (
    <div className="relative rounded-xl overflow-hidden border border-border bg-background-secondary">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border">
        <span className="text-xs text-text-muted">Bảng công việc — {project.name}</span>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setKey((k) => k + 1)}
            title="Tải lại"
          >
            <RefreshCw size={13} />
          </Button>
          <a
            href={boardUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="h-7 w-7 rounded flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-surface-hover transition-colors"
            title="Mở trong tab mới"
          >
            <ExternalLink size={13} />
          </a>
        </div>
      </div>
      <iframe
        key={key}
        src={boardUrl}
        className="focalboard-embed"
        allow="clipboard-read; clipboard-write"
        title="Bảng công việc"
      />
    </div>
  );
}
