import { cn } from '../../lib/utils';

export function Badge({ children, className, variant = 'default' }) {
  const variants = {
    default: 'bg-surface border-border text-text-secondary',
    primary: 'bg-primary/15 border-primary/25 text-primary',
    success: 'bg-success/10 border-success/20 text-success',
    warning: 'bg-warning/10 border-warning/20 text-warning',
    danger: 'bg-danger/10 border-danger/20 text-danger',
    violet: 'bg-accent/10 border-accent/20 text-accent',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border',
        variants[variant] || variants.default,
        className
      )}
    >
      {children}
    </span>
  );
}

// Avatar component
export function Avatar({ src, name, size = 'md', className }) {
  const sizes = {
    sm: 'h-6 w-6 text-xs',
    md: 'h-8 w-8 text-sm',
    lg: 'h-10 w-10 text-base',
    xl: 'h-14 w-14 text-xl',
  };

  const initials = name
    ? name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
    : '?';

  return (
    <div className={cn('relative flex-shrink-0', className)}>
      {src ? (
        <img
          src={src}
          alt={name}
          className={cn('rounded-full object-cover', sizes[size])}
        />
      ) : (
        <div
          className={cn(
            'rounded-full flex items-center justify-center font-semibold',
            'bg-primary/20 text-primary border border-primary/30',
            sizes[size]
          )}
        >
          {initials}
        </div>
      )}
    </div>
  );
}

// Spinner
export function Spinner({ size = 'md', className }) {
  const sizes = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-8 w-8' };
  return (
    <div
      className={cn(
        'animate-spin rounded-full border-2 border-border border-t-primary',
        sizes[size],
        className
      )}
    />
  );
}

// Empty state
export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center gap-3">
      {Icon && <Icon size={40} className="text-text-muted opacity-50" />}
      <h3 className="text-base font-medium text-text-secondary">{title}</h3>
      {description && <p className="text-sm text-text-muted max-w-xs">{description}</p>}
      {action}
    </div>
  );
}

// Toast (simple)
export function ErrorMessage({ error }) {
  if (!error) return null;
  return (
    <div className="rounded-md bg-danger/10 border border-danger/20 p-3 text-sm text-danger">
      {error}
    </div>
  );
}
