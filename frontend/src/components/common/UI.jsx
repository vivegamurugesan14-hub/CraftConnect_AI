import React from 'react';
import { cn } from '../../utils/cn';

export const Button = React.forwardRef(
  ({ className, variant = 'primary', size = 'md', children, ...props }, ref) => {
    const variants = {
      primary: 'bg-forest-800 hover:bg-forest-900 text-white border border-transparent',
      secondary: 'bg-forest-50 hover:bg-forest-100 text-forest-900 border border-forest-200',
      outline: 'bg-white hover:bg-stone-50 text-stone-700 border border-stone-300',
      danger: 'bg-red-600 hover:bg-red-700 text-white border border-transparent',
      ghost: 'hover:bg-stone-100 text-stone-700 border border-transparent',
    };
    const sizes = {
      sm: 'px-3 py-1.5 text-xs',
      md: 'px-4 py-2 text-sm',
      lg: 'px-5 py-2.5 text-sm',
    };
    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-forest-700/30 disabled:opacity-50 disabled:pointer-events-none',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';

export const Card = ({ className, children }) => (
  <div className={cn('bg-white border border-stone-200/90 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)]', className)}>
    {children}
  </div>
);

export const CardHeader = ({ className, title, subtitle, action }) => (
  <div className={cn('px-5 py-4 border-b border-stone-100 flex items-start justify-between gap-4', className)}>
    <div>
      <h3 className="text-sm font-semibold text-stone-900">{title}</h3>
      {subtitle && <p className="text-xs text-stone-500 mt-0.5">{subtitle}</p>}
    </div>
    {action}
  </div>
);

export const CardBody = ({ className, children }) => (
  <div className={cn('p-5', className)}>{children}</div>
);

export const Input = React.forwardRef(({ className, label, error, ...props }, ref) => (
  <div className="space-y-1.5">
    {label && <label className="block text-xs font-medium text-stone-700">{label}</label>}
    <input
      ref={ref}
      className={cn(
        'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-forest-700 focus:outline-none focus:ring-2 focus:ring-forest-700/15',
        error && 'border-red-400 focus:border-red-500',
        className
      )}
      {...props}
    />
    {error && <p className="text-xs text-red-600">{error}</p>}
  </div>
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef(({ className, label, error, ...props }, ref) => (
  <div className="space-y-1.5">
    {label && <label className="block text-xs font-medium text-stone-700">{label}</label>}
    <textarea
      ref={ref}
      className={cn(
        'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-forest-700 focus:outline-none focus:ring-2 focus:ring-forest-700/15',
        error && 'border-red-400',
        className
      )}
      {...props}
    />
    {error && <p className="text-xs text-red-600">{error}</p>}
  </div>
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef(({ className, label, error, children, ...props }, ref) => (
  <div className="space-y-1.5">
    {label && <label className="block text-xs font-medium text-stone-700">{label}</label>}
    <select
      ref={ref}
      className={cn(
        'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-forest-700 focus:outline-none focus:ring-2 focus:ring-forest-700/15',
        error && 'border-red-400',
        className
      )}
      {...props}
    >
      {children}
    </select>
    {error && <p className="text-xs text-red-600">{error}</p>}
  </div>
));
Select.displayName = 'Select';

export const Badge = ({ variant = 'neutral', className, children }) => {
  const styles = {
    neutral: 'bg-stone-100 text-stone-700 border-stone-200',
    success: 'bg-emerald-50 text-forest-800 border-emerald-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    danger: 'bg-red-50 text-red-800 border-red-200',
    info: 'bg-sky-50 text-sky-800 border-sky-200',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border',
        styles[variant] || styles.neutral,
        className
      )}
    >
      {children}
    </span>
  );
};

export const StatusBadge = ({ status }) => {
  const normalized = String(status || '').toLowerCase();
  let variant = 'neutral';
  if (
    ['approved', 'verified', 'completed', 'passed', 'delivered', 'within_budget', 'paid_simulated', 'accepted'].some(
      (k) => normalized.includes(k)
    )
  ) {
    variant = 'success';
  } else if (
    ['pending', 'in progress', 'sent', 'sample', 'open', 'partially', 'near_limit', 'supplier_declared', 'assembly', 'dispatched'].some(
      (k) => normalized.includes(k)
    )
  ) {
    variant = 'warning';
  } else if (
    ['rejected', 'cancelled', 'failed', 'suspended', 'over_budget', 'rework', 'replacement', 'expired', 'unusual'].some(
      (k) => normalized.includes(k)
    )
  ) {
    variant = 'danger';
  }
  return <Badge variant={variant}>{String(status || 'unknown').replace(/_/g, ' ')}</Badge>;
};

export const StatCard = ({ label, value, hint, icon: Icon }) => (
  <Card className="p-5">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-stone-500">{label}</p>
        <p className="text-2xl font-semibold text-stone-900 mt-1 tracking-tight">{value}</p>
        {hint && <p className="text-xs text-stone-500 mt-1">{hint}</p>}
      </div>
      {Icon && (
        <div className="p-2 rounded-lg bg-forest-50 text-forest-800 border border-forest-100">
          <Icon className="w-4 h-4" />
        </div>
      )}
    </div>
  </Card>
);

export const LoadingSkeleton = ({ rows = 3 }) => (
  <div className="space-y-3 animate-pulse">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="h-14 bg-stone-200/70 rounded-xl" />
    ))}
  </div>
);

export const EmptyState = ({ title, description, action }) => (
  <Card className="p-10 text-center">
    <h4 className="text-sm font-semibold text-stone-800">{title}</h4>
    <p className="text-xs text-stone-500 mt-1.5 max-w-md mx-auto leading-relaxed">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </Card>
);

export const AlertBanner = ({ type = 'info', message, onClose }) => {
  if (!message) return null;
  const styles = {
    info: 'bg-sky-50 border-sky-200 text-sky-900',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    warning: 'bg-amber-50 border-amber-200 text-amber-900',
    error: 'bg-red-50 border-red-200 text-red-900',
  };
  return (
    <div className={cn('px-4 py-3 rounded-lg border text-xs flex items-center justify-between gap-3', styles[type])}>
      <span>{message}</span>
      {onClose && (
        <button type="button" onClick={onClose} className="font-semibold underline">
          Dismiss
        </button>
      )}
    </div>
  );
};
