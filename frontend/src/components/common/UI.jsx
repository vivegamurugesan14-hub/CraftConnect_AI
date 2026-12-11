import React from 'react';
import { cn } from '../../utils/cn';

export const Button = React.forwardRef(
  ({ className, variant = 'primary', size = 'md', children, ...props }, ref) => {
    const variants = {
      primary: 'bg-forest-800 hover:bg-forest-900 text-white shadow-sm',
      secondary: 'bg-emerald-50 hover:bg-emerald-100 text-forest-900 border border-emerald-200',
      outline: 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-300',
      danger: 'bg-red-600 hover:bg-red-700 text-white',
      ghost: 'hover:bg-slate-100 text-slate-700',
    };
    const sizes = {
      sm: 'px-3 py-1.5 text-xs',
      md: 'px-4 py-2 text-sm',
      lg: 'px-5 py-2.5 text-base',
    };
    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-forest-600/40 disabled:opacity-50 disabled:pointer-events-none',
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
  <div className={cn('bg-white border border-slate-200/90 rounded-xl shadow-sm', className)}>
    {children}
  </div>
);

export const CardHeader = ({ className, title, subtitle, action }) => (
  <div className={cn('px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-4', className)}>
    <div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
    </div>
    {action}
  </div>
);

export const CardBody = ({ className, children }) => (
  <div className={cn('p-5', className)}>{children}</div>
);

export const Input = React.forwardRef(({ className, label, error, ...props }, ref) => (
  <div className="space-y-1">
    {label && <label className="block text-xs font-medium text-slate-700">{label}</label>}
    <input
      ref={ref}
      className={cn(
        'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-forest-700 focus:outline-none focus:ring-2 focus:ring-forest-600/20',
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
  <div className="space-y-1">
    {label && <label className="block text-xs font-medium text-slate-700">{label}</label>}
    <textarea
      ref={ref}
      className={cn(
        'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-forest-700 focus:outline-none focus:ring-2 focus:ring-forest-600/20',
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
  <div className="space-y-1">
    {label && <label className="block text-xs font-medium text-slate-700">{label}</label>}
    <select
      ref={ref}
      className={cn(
        'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-forest-700 focus:outline-none focus:ring-2 focus:ring-forest-600/20',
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
    neutral: 'bg-slate-100 text-slate-700 border-slate-200',
    success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    danger: 'bg-red-50 text-red-800 border-red-200',
    info: 'bg-sky-50 text-sky-800 border-sky-200',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border',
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
    <div className="flex items-start justify-between">
      <div>
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
        {hint && <p className="text-xs text-slate-500 mt-1">{hint}</p>}
      </div>
      {Icon && (
        <div className="p-2.5 rounded-lg bg-emerald-50 text-forest-800">
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  </Card>
);

export const LoadingSkeleton = ({ rows = 3 }) => (
  <div className="space-y-3 animate-pulse">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="h-14 bg-slate-200/70 rounded-xl" />
    ))}
  </div>
);

export const EmptyState = ({ title, description, action }) => (
  <Card className="p-10 text-center">
    <h4 className="text-base font-semibold text-slate-800">{title}</h4>
    <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">{description}</p>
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
    <div className={cn('px-4 py-3 rounded-lg border text-sm flex items-center justify-between gap-3', styles[type])}>
      <span>{message}</span>
      {onClose && (
        <button type="button" onClick={onClose} className="text-xs font-semibold underline">
          Dismiss
        </button>
      )}
    </div>
  );
};
