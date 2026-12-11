import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../../context/AuthContext';
import { AlertBanner, Button, Card, CardBody, Input, Select, Textarea } from '../../components/common/UI';

const loginSchema = z.object({
  email: z.string().email('Valid email required'),
  password: z.string().min(1, 'Password is required'),
});

export const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values) => {
    setError('');
    try {
      const data = await login(values);
      const role = data.user.role;
      const redirectTo = searchParams.get('redirect');
      if (redirectTo && redirectTo.startsWith(`/${role}/`)) {
        navigate(redirectTo);
      } else if (role === 'admin') {
        navigate('/admin/dashboard');
      } else if (role === 'supplier') {
        navigate('/supplier/dashboard');
      } else {
        navigate('/customer/dashboard');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <Card>
        <CardBody className="p-6 sm:p-8 space-y-5">
          <div>
            <h1 className="text-xl font-semibold text-stone-900">Sign In to CraftConnect AI</h1>
            <p className="text-xs text-stone-500 mt-1">
              Access your Corporate Buyer, Supplier, or Admin portal.
            </p>
          </div>
          {error && <AlertBanner type="error" message={error} />}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input label="Email" type="email" {...register('email')} error={errors.email?.message} />
            <Input label="Password" type="password" {...register('password')} error={errors.password?.message} />
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>
          <div className="pt-4 border-t border-stone-100 text-xs text-stone-600 flex flex-wrap justify-between gap-2">
            <Link to="/register/customer" className="text-forest-800 font-medium hover:underline">
              Register Corporate Buyer
            </Link>
            <Link to="/register/supplier" className="text-forest-800 font-medium hover:underline">
              Register Supplier
            </Link>
          </div>
        </CardBody>
      </Card>
    </div>
  );
};

const customerSchema = z.object({
  fullName: z.string().min(2, 'Full name required'),
  email: z.string().email('Valid business email required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  phone: z.string().min(7, 'Phone number required'),
  companyName: z.string().min(2, 'Company name required'),
  gstNumber: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
});

export const RegisterCustomerPage = () => {
  const { registerCustomer } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(customerSchema) });

  const onSubmit = async (values) => {
    setError('');
    try {
      await registerCustomer({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        phone: values.phone,
        companyName: values.companyName,
        gstNumber: values.gstNumber || '',
        companyAddress: { city: values.city || '', state: values.state || '', country: 'India' },
      });
      navigate('/customer/dashboard');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-12">
      <Card>
        <CardBody className="p-6 sm:p-8 space-y-5">
          <div>
            <h1 className="text-xl font-semibold text-stone-900">Corporate Buyer Registration</h1>
            <p className="text-xs text-stone-500 mt-1">
              Create your company procurement account to generate AI hampers and collect quotes.
            </p>
          </div>
          {error && <AlertBanner type="error" message={error} />}
          <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Full Name" {...register('fullName')} error={errors.fullName?.message} />
            <Input label="Business Email" type="email" {...register('email')} error={errors.email?.message} />
            <Input label="Phone Number" {...register('phone')} error={errors.phone?.message} />
            <Input label="Password" type="password" {...register('password')} error={errors.password?.message} />
            <Input label="Company Name" className="sm:col-span-2" {...register('companyName')} error={errors.companyName?.message} />
            <Input label="GST Number (Optional)" {...register('gstNumber')} />
            <Input label="City" {...register('city')} />
            <div className="sm:col-span-2 pt-2">
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? 'Creating Corporate Account...' : 'Create Corporate Account'}
              </Button>
            </div>
          </form>
          <p className="text-xs text-stone-500 text-center">
            Already registered?{' '}
            <Link to="/login" className="text-forest-800 font-medium hover:underline">
              Sign In
            </Link>
          </p>
        </CardBody>
      </Card>
    </div>
  );
};

const supplierSchema = z.object({
  ownerName: z.string().min(2, 'Owner name required'),
  businessName: z.string().min(2, 'Business name required'),
  email: z.string().email('Valid email required'),
  password: z.string().min(8, 'Minimum 8 characters'),
  phone: z.string().min(7, 'Phone required'),
  category: z.enum(['handicraft', 'eco_friendly', 'sustainable_lifestyle', 'organic', 'sustainable_packaging']),
  address: z.string().min(5, 'Address required'),
  city: z.string().optional(),
  description: z.string().min(10, 'Description (min 10 chars) required'),
  totalMonthlyCapacity: z.coerce.number().min(10),
  sustainabilityEvidenceSummary: z.string().optional(),
});

export const RegisterSupplierPage = () => {
  const { registerSupplier } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(supplierSchema),
    defaultValues: { category: 'eco_friendly', totalMonthlyCapacity: 1000 },
  });

  const onSubmit = async (values) => {
    setError('');
    try {
      await registerSupplier({
        ...values,
        location: { city: values.city || '', country: 'India' },
      });
      navigate('/supplier/dashboard');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <Card>
        <CardBody className="p-6 sm:p-8 space-y-5">
          <div>
            <h1 className="text-xl font-semibold text-stone-900">Supplier & Manufacturer Onboarding</h1>
            <p className="text-xs text-stone-500 mt-1">
              New suppliers start with Pending Verification status until reviewed by Platform Admin.
            </p>
          </div>
          {error && <AlertBanner type="error" message={error} />}
          <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Owner / Contact Name" {...register('ownerName')} error={errors.ownerName?.message} />
            <Input label="Business Name" {...register('businessName')} error={errors.businessName?.message} />
            <Input label="Email" type="email" {...register('email')} error={errors.email?.message} />
            <Input label="Password" type="password" {...register('password')} error={errors.password?.message} />
            <Input label="Phone Number" {...register('phone')} error={errors.phone?.message} />
            <Select label="Business Category" {...register('category')} error={errors.category?.message}>
              <option value="handicraft">Handicraft Manufacturers</option>
              <option value="eco_friendly">Eco-Friendly Manufacturers</option>
              <option value="sustainable_lifestyle">Sustainable Lifestyle Brands</option>
              <option value="organic">Organic Product Manufacturers</option>
              <option value="sustainable_packaging">Sustainable Packaging Manufacturers</option>
            </Select>
            <Input label="Business Address" {...register('address')} error={errors.address?.message} />
            <Input label="Monthly Production Capacity (units)" type="number" {...register('totalMonthlyCapacity')} error={errors.totalMonthlyCapacity?.message} />
            <div className="sm:col-span-2">
              <Textarea label="Business & Craft Description" rows={3} {...register('description')} error={errors.description?.message} />
            </div>
            <div className="sm:col-span-2">
              <Textarea label="Sustainability Practices / Certifications Summary" rows={2} {...register('sustainabilityEvidenceSummary')} />
            </div>
            <div className="sm:col-span-2 pt-2">
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? 'Submitting Application...' : 'Register Supplier Account'}
              </Button>
            </div>
          </form>
          <p className="text-xs text-stone-500 text-center">
            Already registered?{' '}
            <Link to="/login" className="text-forest-800 font-medium hover:underline">
              Sign In
            </Link>
          </p>
        </CardBody>
      </Card>
    </div>
  );
};
