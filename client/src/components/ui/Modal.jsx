import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

export function Modal({ children, open, onOpenChange }) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      {children}
    </DialogPrimitive.Root>
  );
}

export function ModalTrigger({ children }) {
  return <DialogPrimitive.Trigger asChild>{children}</DialogPrimitive.Trigger>;
}

export function ModalContent({ children, className, title, description }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm data-[state=open]:animate-fade-in" />
      <DialogPrimitive.Content
        className={cn(
          'fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2',
          'bg-background-secondary border border-border rounded-xl shadow-modal',
          'data-[state=open]:animate-slide-up',
          'focus:outline-none',
          className
        )}
      >
        {(title || description) && (
          <div className="flex items-start justify-between p-5 border-b border-border">
            <div>
              {title && <DialogPrimitive.Title className="text-base font-semibold text-text-primary">{title}</DialogPrimitive.Title>}
              {description && <DialogPrimitive.Description className="text-sm text-text-muted mt-0.5">{description}</DialogPrimitive.Description>}
            </div>
            <DialogPrimitive.Close className="rounded-md p-1 text-text-muted hover:text-text-primary hover:bg-surface transition-colors">
              <X size={16} />
            </DialogPrimitive.Close>
          </div>
        )}
        <div className="p-5">{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function ModalFooter({ children }) {
  return <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-border">{children}</div>;
}
