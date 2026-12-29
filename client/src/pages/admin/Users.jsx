import React, { useEffect, useState } from 'react';
import { UserPlus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import useAuthStore from '../../store/authStore';
import AdminLayout from '../../components/layout/AdminLayout';
import ConfirmModal from '../../components/common/ConfirmModal';

export default function AdminUsers() {
  const currentUser = useAuthStore((s) => s.user);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ fullName: '', username: '', email: '', password: '', role: 'billing' });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => {
    api.get('/admin/users').then((r) => setUsers(r.data.users || [])).catch(() => {});
  };

  useEffect(load, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/users', form);
      toast.success('Staff account created');
      setForm({ fullName: '', username: '', email: '', password: '', role: 'billing' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create user');
    }
  };

  const handleToggle = async (id) => {
    try {
      await api.put(`/admin/users/${id}/toggle`);
      toast.success('User status updated');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/users/${deleteTarget._id}`);
      toast.success(`Deleted ${deleteTarget.fullName}`);
      setUsers((prev) => prev.filter((u) => u._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete user');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout title="Users & Staff Management" subtitle="Manage citizens, counter billing operators, and admins">
      <div className="grid lg:grid-cols-3 gap-6">
        <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3 h-fit">
          <h2 className="font-extrabold text-gray-900 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-orange-500" /> Add Staff / Operator
          </h2>
          <input required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm" />
          <input required placeholder="Username (e.g. counter2)" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm" />
          <input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm" />
          <input required type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm" />
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm bg-white">
            <option value="billing">Billing Operator</option>
            <option value="admin">Admin</option>
          </select>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold">
            Create Account
          </button>
        </form>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Contact / Username</th>
                <th className="px-4 py-3 text-left">Role</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((u) => {
                const isSelf = u._id === currentUser?._id;
                return (
                  <tr key={u._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-bold text-gray-900">{u.fullName}</p>
                      <p className="text-xs text-gray-400">{u.businessName}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">
                      {u.email || u.username} {u.phone ? `• ${u.phone}` : ''}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2.5 py-1 rounded-full bg-gray-100 text-gray-800 text-xs font-bold uppercase">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleToggle(u._id)}
                        disabled={isSelf}
                        className={`px-2.5 py-1 rounded-full text-xs font-bold disabled:opacity-40 ${
                          u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Disabled'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setDeleteTarget(u)}
                        disabled={isSelf}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold disabled:opacity-30"
                        title={isSelf ? 'Cannot delete your own account' : 'Delete User'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete User / Staff"
        message="Please confirm that you want to delete this user or staff account"
        itemLabel={deleteTarget ? `${deleteTarget.fullName} (${deleteTarget.role.toUpperCase()} — ${deleteTarget.email || deleteTarget.username})` : ''}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
