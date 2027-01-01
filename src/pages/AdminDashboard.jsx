import React, { useState, useEffect } from 'react';
import api from '../api';
import { 
  IoAnalytics, 
  IoWarning, 
  IoPeople, 
  IoArrowBack,
  IoBan,
  IoCheckmarkCircle,
  IoTrash
} from 'react-icons/io5';
import { useNavigate } from 'react-router-dom';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('analytics'); // 'analytics', 'reports', 'users'
  const [analytics, setAnalytics] = useState(null);
  const [reports, setReports] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const navigate = useNavigate();

  // Load selected tab data
  useEffect(() => {
    loadTabData();
  }, [activeTab]);

  const loadTabData = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      if (activeTab === 'analytics') {
        const res = await api.get('/admin/analytics');
        if (res.data.success) {
          setAnalytics(res.data.analytics);
        }
      } else if (activeTab === 'reports') {
        const res = await api.get('/admin/reports');
        if (res.data.success) {
          setReports(res.data.reports);
        }
      } else if (activeTab === 'users') {
        // Load all users from generic search or admin user lists
        const res = await api.get('/users');
        if (res.data.success) {
          setUsers(res.data.users);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  // Toggle user ban
  const handleBanToggle = async (targetUser) => {
    try {
      const endpoint = `/admin/users/${targetUser._id}/${targetUser.isBanned ? 'unban' : 'ban'}`;
      const res = await api.put(endpoint);
      if (res.data.success) {
        setSuccess(`User ${targetUser.username} ${targetUser.isBanned ? 'unbanned' : 'banned'} successfully`);
        loadTabData(); // reload list
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Ban/Unban action failed');
    }
  };

  // Resolve report
  const handleResolveReport = async (reportId) => {
    try {
      const res = await api.put(`/admin/reports/${reportId}/resolve`);
      if (res.data.success) {
        setSuccess('Report marked resolved');
        loadTabData();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resolve report');
    }
  };

  // Force delete message
  const handleDeleteMessage = async (messageId, reportId) => {
    if (!window.confirm('Are you sure you want to moderate and remove this message for everyone?')) return;
    try {
      const res = await api.delete(`/admin/messages/${messageId}`);
      if (res.data.success) {
        setSuccess('Inappropriate message moderated');
        if (reportId) {
          await handleResolveReport(reportId);
        } else {
          loadTabData();
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete message');
    }
  };

  return (
    <div className="admin-dashboard animate-fade-in">
      {/* Sidebar Panel */}
      <div className="admin-sidebar">
        <button onClick={() => navigate('/')} style={{ display: 'flex', alignContent: 'center', gap: '8px', color: 'var(--text-muted)', marginBottom: '20px', fontWeight: 'bold' }}>
          <IoArrowBack size={20} /> Back to Chat
        </button>

        <h2 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '16px' }}>Control Panel</h2>

        <div className="flex-col gap-sm">
          <button 
            className={`btn btn-secondary ${activeTab === 'analytics' ? 'btn-primary' : ''}`}
            onClick={() => setActiveTab('analytics')}
            style={{ justifyContent: 'flex-start' }}
          >
            <IoAnalytics size={18} /> Overview
          </button>

          <button 
            className={`btn btn-secondary ${activeTab === 'reports' ? 'btn-primary' : ''}`}
            onClick={() => setActiveTab('reports')}
            style={{ justifyContent: 'flex-start' }}
          >
            <IoWarning size={18} /> Reports ({reports.filter(r => r.status === 'pending').length})
          </button>

          <button 
            className={`btn btn-secondary ${activeTab === 'users' ? 'btn-primary' : ''}`}
            onClick={() => setActiveTab('users')}
            style={{ justifyContent: 'flex-start' }}
          >
            <IoPeople size={18} /> Manage Users
          </button>
        </div>
      </div>

      {/* Main Panel */}
      <div className="admin-main">
        {error && (
          <div style={{ padding: '12px', color: 'var(--text-danger)', border: '1px solid var(--text-danger)', borderRadius: '8px', background: 'rgba(242, 63, 67, 0.1)', marginBottom: '16px' }}>
            {error}
          </div>
        )}

        {success && (
          <div style={{ padding: '12px', color: 'var(--text-positive)', border: '1px solid var(--text-positive)', borderRadius: '8px', background: 'rgba(35, 165, 90, 0.1)', marginBottom: '16px' }}>
            {success}
          </div>
        )}

        {loading ? (
          <div>Loading administrative logs...</div>
        ) : (
          <>
            {/* Overview & Analytics Tab */}
            {activeTab === 'analytics' && analytics && (
              <div>
                <h1 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '24px' }}>Overview Dashboard</h1>
                <div className="analytics-grid">
                  <div className="analytics-card">
                    <div style={{ color: 'var(--text-muted)' }}>Total Users</div>
                    <div className="analytics-value">{analytics.totalUsers}</div>
                  </div>
                  <div className="analytics-card">
                    <div style={{ color: 'var(--text-muted)' }}>Online Users</div>
                    <div className="analytics-value" style={{ color: 'var(--color-online)' }}>{analytics.onlineUsers}</div>
                  </div>
                  <div className="analytics-card">
                    <div style={{ color: 'var(--text-muted)' }}>Total Groups</div>
                    <div className="analytics-value">{analytics.totalGroups}</div>
                  </div>
                  <div className="analytics-card">
                    <div style={{ color: 'var(--text-muted)' }}>Total Messages Sent</div>
                    <div className="analytics-value">{analytics.totalMessages}</div>
                  </div>
                  <div className="analytics-card">
                    <div style={{ color: 'var(--text-muted)' }}>Pending Reports</div>
                    <div className="analytics-value" style={{ color: 'var(--color-dnd)' }}>{analytics.pendingReports}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Reports Tab */}
            {activeTab === 'reports' && (
              <div>
                <h1 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '24px' }}>Flagged Reports Manager</h1>
                
                {reports.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)' }}>No reports filed yet.</p>
                ) : (
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Reported User</th>
                        <th>Reporter</th>
                        <th>Reason</th>
                        <th>Associated Message</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reports.map(report => (
                        <tr key={report._id}>
                          <td>
                            <strong>{report.reportedUser?.name}</strong>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>@{report.reportedUser?.username}</div>
                          </td>
                          <td>
                            <strong>{report.reportedBy?.name}</strong>
                          </td>
                          <td>{report.reason}</td>
                          <td>
                            {report.messageRef ? (
                              <div style={{ fontStyle: 'italic', maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                "{report.messageRef.message || 'Media file'}"
                              </div>
                            ) : (
                              <span style={{ color: 'var(--text-muted)' }}>N/A (Reported profile)</span>
                            )}
                          </td>
                          <td>
                            <span style={{ 
                              padding: '2px 8px', 
                              borderRadius: '12px', 
                              fontSize: '11px',
                              backgroundColor: report.status === 'resolved' ? 'rgba(35, 165, 90, 0.2)' : 'rgba(242, 63, 67, 0.2)',
                              color: report.status === 'resolved' ? 'var(--text-positive)' : 'var(--text-danger)'
                            }}>
                              {report.status}
                            </span>
                          </td>
                          <td>
                            <div className="flex gap-sm">
                              {report.status === 'pending' && (
                                <button onClick={() => handleResolveReport(report._id)} className="btn btn-secondary" style={{ padding: '4px 8px', fontSize: '12px', color: 'var(--text-positive)' }}>
                                  <IoCheckmarkCircle /> Resolve
                                </button>
                              )}
                              {report.messageRef && !report.messageRef.deleted && (
                                <button onClick={() => handleDeleteMessage(report.messageRef._id, report._id)} className="btn btn-danger" style={{ padding: '4px 8px', fontSize: '12px' }}>
                                  <IoTrash /> Delete Msg
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* Users Tab */}
            {activeTab === 'users' && (
              <div>
                <h1 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '24px' }}>User Access Control</h1>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Display Name</th>
                      <th>Username</th>
                      <th>Email</th>
                      <th>Joined</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(targetUser => (
                      <tr key={targetUser._id}>
                        <td><strong>{targetUser.name}</strong></td>
                        <td>@{targetUser.username}</td>
                        <td>{targetUser.email}</td>
                        <td>{new Date(targetUser.createdAt).toLocaleDateString()}</td>
                        <td>
                          <span style={{ 
                            padding: '2px 8px', 
                            borderRadius: '12px', 
                            fontSize: '11px',
                            backgroundColor: targetUser.isBanned ? 'rgba(242, 63, 67, 0.2)' : 'rgba(35, 165, 90, 0.2)',
                            color: targetUser.isBanned ? 'var(--text-danger)' : 'var(--text-positive)'
                          }}>
                            {targetUser.isBanned ? 'Banned' : 'Active'}
                          </span>
                        </td>
                        <td>
                          {targetUser.role !== 'admin' && (
                            <button 
                              onClick={() => handleBanToggle(targetUser)} 
                              className={`btn ${targetUser.isBanned ? 'btn-primary' : 'btn-danger'}`}
                              style={{ padding: '4px 8px', fontSize: '12px' }}
                            >
                              <IoBan /> {targetUser.isBanned ? 'Unban User' : 'Ban User'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
