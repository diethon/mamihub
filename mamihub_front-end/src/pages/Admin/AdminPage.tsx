import { Routes, Route, Navigate } from 'react-router';
import { AdminLayout } from './AdminLayout';
import { AdminDashboard } from './AdminDashboard';
import { AdminListings, AdminListingDetail } from './AdminListings';
import { AdminUsers, AdminUserDetail } from './AdminUsers';
import { AdminReports, AdminCategories, AdminOrders, AdminOrderDetail, AdminSettings } from './AdminOperations';
import { AdminEmptyState } from './components/AdminUi';
import { AdminAuditLogs } from './AdminAuditLogs';
import { AdminReportDetail } from './AdminReportDetail';
import { AdminFeedback } from './AdminFeedback';

export function AdminPage() {
  return <Routes><Route element={<AdminLayout />}>
    <Route index element={<Navigate to="dashboard" replace />} />
    <Route path="dashboard" element={<AdminDashboard />} />
    <Route path="listings" element={<AdminListings />} />
    <Route path="listings/pending" element={<AdminListings />} />
    <Route path="listings/:id" element={<AdminListingDetail />} />
    <Route path="users" element={<AdminUsers />} />
    <Route path="users/:id" element={<AdminUserDetail />} />
    <Route path="orders" element={<AdminOrders />} />
    <Route path="orders/:id" element={<AdminOrderDetail />} />
    <Route path="reports" element={<AdminReports />} />
    <Route path="reports/:id" element={<AdminReportDetail />} />
    <Route path="categories" element={<AdminCategories />} />
    <Route path="settings" element={<AdminSettings />} />
    <Route path="audit-logs" element={<AdminAuditLogs />} />
    <Route path="feedback" element={<AdminFeedback />} />
    <Route path="*" element={<AdminEmptyState title="Không tìm thấy trang quản trị" description="Chọn một mục trên thanh điều hướng để tiếp tục." />} />
  </Route></Routes>;
}
