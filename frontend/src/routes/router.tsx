import { createBrowserRouter, Navigate } from 'react-router-dom';
import { CustomerLayout } from '@/layouts/CustomerLayout';
import { OperationsLayout } from '@/layouts/OperationsLayout';
import { RequireRole } from '@/routes/RequireRole';

import { HomePage } from '@/pages/public/HomePage';
import { LoginPage } from '@/pages/public/LoginPage';
import { RegisterPage } from '@/pages/public/RegisterPage';

import { CustomerDashboardPage } from '@/pages/customer/CustomerDashboardPage';
import { BrowseCourtsPage } from '@/pages/customer/BrowseCourtsPage';
import { ReviewBookingPage } from '@/pages/customer/ReviewBookingPage';
import { MyBookingsPage } from '@/pages/customer/MyBookingsPage';
import { BookingDetailsPage } from '@/pages/customer/BookingDetailsPage';
import { MyProfilePage } from '@/pages/customer/MyProfilePage';
import { EditProfilePage } from '@/pages/customer/EditProfilePage';

import { StaffOverviewPage } from '@/pages/staff/StaffOverviewPage';
import { StaffBookingsPage } from '@/pages/staff/StaffBookingsPage';
import { CancellationsPage } from '@/pages/staff/CancellationsPage';
import { PaymentPage } from '@/pages/staff/PaymentPage';
import { PaymentDetailsPage } from '@/pages/staff/PaymentDetailsPage';

import { ReportsPage } from '@/pages/manager/ReportsPage';
import { CourtsPage } from '@/pages/manager/CourtsPage';
import { CourtFormPage } from '@/pages/manager/CourtFormPage';
import { RentalPricesPage } from '@/pages/manager/RentalPricesPage';
import { PriceRulePage } from '@/pages/manager/PriceRulePage';
import { AccountsPage } from '@/pages/manager/AccountsPage';
import { CreateStaffPage } from '@/pages/manager/CreateStaffPage';
import { EditAccountPage } from '@/pages/manager/EditAccountPage';

export const router = createBrowserRouter([
  {
    element: <CustomerLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/courts', element: <BrowseCourtsPage /> },
      {
        path: '/customer',
        element: (
          <RequireRole allowedRoles={['Customer']}>
            <CustomerDashboardPage />
          </RequireRole>
        ),
      },
      {
        path: '/booking/review',
        element: (
          <RequireRole allowedRoles={['Customer']}>
            <ReviewBookingPage />
          </RequireRole>
        ),
      },
      {
        path: '/my-bookings',
        element: (
          <RequireRole allowedRoles={['Customer']}>
            <MyBookingsPage />
          </RequireRole>
        ),
      },
      {
        path: '/my-bookings/:id',
        element: (
          <RequireRole allowedRoles={['Customer']}>
            <BookingDetailsPage />
          </RequireRole>
        ),
      },
      {
        path: '/my-profile',
        element: (
          <RequireRole allowedRoles={['Customer']}>
            <MyProfilePage />
          </RequireRole>
        ),
      },
      {
        path: '/my-profile/edit',
        element: (
          <RequireRole allowedRoles={['Customer']}>
            <EditProfilePage />
          </RequireRole>
        ),
      },
    ],
  },
  {
    path: '/staff',
    element: (
      <RequireRole allowedRoles={['Reception Staff']}>
        <OperationsLayout />
      </RequireRole>
    ),
    children: [
      { index: true, element: <StaffOverviewPage /> },
      { path: 'bookings', element: <StaffBookingsPage /> },
      { path: 'bookings/:id/payment', element: <PaymentPage /> },
      { path: 'bookings/:id/payment/details', element: <PaymentDetailsPage /> },
      { path: 'cancellations', element: <CancellationsPage /> },
    ],
  },
  {
    path: '/manager',
    element: (
      <RequireRole allowedRoles={['Manager']}>
        <OperationsLayout />
      </RequireRole>
    ),
    children: [
      { index: true, element: <ReportsPage /> },
      { path: 'courts', element: <CourtsPage /> },
      { path: 'courts/new', element: <CourtFormPage /> },
      { path: 'courts/:code/edit', element: <CourtFormPage /> },
      { path: 'prices', element: <RentalPricesPage /> },
      { path: 'prices/new', element: <PriceRulePage /> },
      { path: 'prices/:id/edit', element: <PriceRulePage /> },
      { path: 'accounts', element: <AccountsPage /> },
      { path: 'accounts/new', element: <CreateStaffPage /> },
      { path: 'accounts/:id/edit', element: <EditAccountPage /> },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
