import React, { useState } from 'react';
import { useChat } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../api';
import { IoShieldCheckmark, IoPersonAdd, IoExit, IoTrash, IoBan, IoWarning } from 'react-icons/io5';
import { getMediaUrl } from '../../utils/media';

const UserProfilePanel = ({ onClose }) => {
  const { activeChat, selectChat, loadChats, loadGroups } = useChat();
  const { user: currentUser } = useAuth();
  const { isUserOnline } = useSocket();
  const [reportReason, setReportReason] = useState('');
  const [showReportInput, setShowReportInput] = useState(false);
  const [showAddMembers, setShowAddMembers] = useState(false);
  const [newMemberUsername, setNewMemberUsername] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (!activeChat) return null;

  const isGroup = activeChat.chatType === 'group';
  const recipient = activeChat.recipient;
  const isOnline = !isGroup && isUserOnline(recipient?._id);

  // Block/Unblock Direct User
  const handleBlockToggle = async () => {
    try {
      const isBlocked = currentUser.blockedUsers?.includes(recipient._id);
      const endpoint = isBlocked ? `/users/${recipient._id}/unblock` : `/users/${recipient._id}/block`;
      const res = await api.post(endpoint);
      if (res.data.success) {
        setSuccess(isBlocked ? 'User unblocked' : 'User blocked');
        // Reload page profile and chats
        window.location.reload();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed');
    }
  };

  // Report User
  const handleReportUser = async (e) => {
    e.preventDefault();
    if (!reportReason) return;
    try {
      const res = await api.post(`/users/${isGroup ? activeChat.createdBy : recipient._id}/report`, {
        reason: reportReason
      });
      if (res.data.success) {
        setSuccess('Report submitted successfully');
        setReportReason('');
        setShowReportInput(false);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Report failed');
    }
  };

  // Group Admin actions: Promote member to Admin
  const handlePromoteAdmin = async (memberId) => {
    try {
      const res = await api.put(`/groups/${activeChat._id}/admin/assign`, { memberId });
      if (res.data.success) {
        setSuccess('Member promoted to Admin');
        selectChat(res.data.group);
        loadGroups();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Promotion failed');
    }
  };

  // Group Admin actions: Demote Admin
  const handleDemoteAdmin = async (memberId) => {
    try {
      const res = await api.put(`/groups/${activeChat._id}/admin/remove`, { memberId });
      if (res.data.success) {
        setSuccess('Admin demoted');
        selectChat(res.data.group);
        loadGroups();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Demotion failed');
    }
  };

  // Group Admin actions: Remove Member
  const handleRemoveMember = async (memberId) => {
    try {
      const res = await api.put(`/groups/${activeChat._id}/members/remove`, { memberId });
      if (res.data.success) {
        setSuccess('Member removed');
        selectChat(res.data.group);
        loadGroups();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Removal failed');
    }
  };

  // Add Member to Group by Username
  const handleAddMemberSubmit = async (e) => {
    e.preventDefault();
    if (!newMemberUsername) return;
    setError('');
    setSuccess('');
    try {
      // Find user by username
      const userRes = await api.get(`/users?search=${newMemberUsername}`);
      const foundUser = userRes.data.users.find(
        u => u.username.toLowerCase() === newMemberUsername.toLowerCase()
      );
      if (!foundUser) {
        setError('User not found');
        return;
      }

      const res = await api.put(`/groups/${activeChat._id}/members/add`, {
        memberIds: [foundUser._id]
      });

      if (res.data.success) {
        setSuccess('User added successfully');
        setNewMemberUsername('');
        setShowAddMembers(false);
        selectChat(res.data.group);
        loadGroups();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add user');
    }
  };

  // Leave Group
  const handleLeaveGroup = async () => {
    if (!window.confirm('Are you sure you want to leave this group?')) return;
    try {
      const res = await api.put(`/groups/${activeChat._id}/leave`);
      if (res.data.success) {
        selectChat(null);
        loadGroups();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to leave group');
    }
  };

  // Dissolve Group
  const handleDissolveGroup = async () => {
    if (!window.confirm('Are you sure you want to dissolve/delete this group? This cannot be undone.')) return;
    try {
      const res = await api.delete(`/groups/${activeChat._id}`);
      if (res.data.success) {
        selectChat(null);
        loadGroups();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to dissolve group');
    }
  };

  const isCurrentUserAdmin = isGroup && activeChat.admins.some(admin => admin._id.toString() === currentUser._id.toString());
  const isCurrentUserCreator = isGroup && activeChat.createdBy.toString() === currentUser._id.toString();

  return (
    <div className="profile-panel">
      <div style={{ alignSelf: 'flex-start', display: 'flex', justifyContent: 'between', width: '100%', marginBottom: '16px' }}>
        <button onClick={onClose} style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: 'bold' }}>Close Profile</button>
      </div>

      {error && <div style={{ color: 'var(--text-danger)', fontSize: '13px', marginBottom: '12px' }}>{error}</div>}
      {success && <div style={{ color: 'var(--text-positive)', fontSize: '13px', marginBottom: '12px' }}>{success}</div>}

      {!isGroup ? (
        // ==========================================
        // Direct Chat Recipient Profile
        // ==========================================
        <>
          {recipient.avatar ? (
            <img src={getMediaUrl(recipient.avatar)} alt={recipient.name} className="profile-panel-avatar" />
          ) : (
            <div className="profile-panel-avatar avatar" style={{ fontSize: '32px' }}>
              {recipient.name[0]}
            </div>
          )}

          <h2 className="profile-panel-name">{recipient.name}</h2>
          <p className="profile-panel-username">@{recipient.username}</p>

          <div className="profile-panel-section">
            <div className="profile-panel-section-title">Status</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
              <span className={`status-indicator ${isOnline ? 'online' : 'offline'}`}></span>
              <span>{isOnline ? 'Online' : 'Offline'}</span>
            </div>
            {recipient.customStatus && (
              <div style={{ marginTop: '8px', fontSize: '13px', fontStyle: 'italic', color: 'var(--text-muted)' }}>
                "{recipient.customStatus}"
              </div>
            )}
          </div>

          <div className="profile-panel-section">
            <div className="profile-panel-section-title">About Me</div>
            <div className="profile-panel-bio">{recipient.bio || 'No bio written yet.'}</div>
          </div>

          <div className="profile-panel-section" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <button className="btn btn-secondary" onClick={handleBlockToggle} style={{ justifyContent: 'flex-start' }}>
              <IoBan size={18} />
              {currentUser.blockedUsers?.includes(recipient._id) ? 'Unblock User' : 'Block User'}
            </button>

            {!showReportInput ? (
              <button className="btn btn-secondary" onClick={() => setShowReportInput(true)} style={{ justifyContent: 'flex-start', color: 'var(--text-danger)' }}>
                <IoWarning size={18} /> Report User
              </button>
            ) : (
              <form onSubmit={handleReportUser} className="flex-col gap-sm">
                <input
                  type="text"
                  placeholder="Reason for report..."
                  className="input-field"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  required
                />
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="submit" className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '12px' }}>Submit</button>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowReportInput(false)} style={{ padding: '6px 12px', fontSize: '12px' }}>Cancel</button>
                </div>
              </form>
            )}
          </div>
        </>
      ) : (
        // ==========================================
        // Group Chat Profile Details
        // ==========================================
        <>
          {activeChat.groupImage ? (
            <img src={getMediaUrl(activeChat.groupImage)} alt={activeChat.groupName} className="profile-panel-avatar" />
          ) : (
            <div className="profile-panel-avatar avatar" style={{ fontSize: '32px' }}>
              {activeChat.groupName[0]}
            </div>
          )}

          <h2 className="profile-panel-name">{activeChat.groupName}</h2>
          <p className="profile-panel-username">Group Chat | {activeChat.members.length} Members</p>

          <div className="profile-panel-section">
            <div className="profile-panel-section-title">Description</div>
            <div className="profile-panel-bio">{activeChat.description || 'No description provided.'}</div>
          </div>

          <div className="profile-panel-section" style={{ maxHeight: '250px', overflowY: 'auto' }}>
            <div className="profile-panel-section-title" style={{ display: 'flex', justifyContent: 'between', alignItems: 'center' }}>
              <span>Members</span>
              {isCurrentUserAdmin && (
                <button onClick={() => setShowAddMembers(prev => !prev)} style={{ color: 'var(--brand)', display: 'flex', alignItems: 'center', gap: '4px', textTransform: 'none' }}>
                  <IoPersonAdd size={14} /> Add
                </button>
              )}
            </div>

            {showAddMembers && (
              <form onSubmit={handleAddMemberSubmit} className="flex-col gap-sm" style={{ marginBottom: '12px' }}>
                <input
                  type="text"
                  placeholder="Username to add..."
                  className="input-field"
                  value={newMemberUsername}
                  onChange={(e) => setNewMemberUsername(e.target.value)}
                  required
                />
                <button type="submit" className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '12px' }}>Invite</button>
              </form>
            )}

            <div className="flex-col gap-sm" style={{ marginTop: '8px' }}>
              {activeChat.members.map(member => {
                const isMemberOnline = isUserOnline(member._id);
                const isMemberAdmin = activeChat.admins.some(admin => admin._id.toString() === member._id.toString());
                const isMemberCreator = activeChat.createdBy.toString() === member._id.toString();

                return (
                  <div key={member._id} className="flex align-center justify-between" style={{ padding: '4px 0' }}>
                    <div className="flex align-center">
                      <div className="avatar-wrapper" style={{ marginRight: '8px' }}>
                        {member.avatar ? (
                          <img src={getMediaUrl(member.avatar)} alt={member.name} className="avatar" style={{ width: '28px', height: '28px' }} />
                        ) : (
                          <div className="avatar" style={{ width: '28px', height: '28px', fontSize: '11px' }}>
                            {member.name[0]}
                          </div>
                        )}
                        <span className={`status-indicator ${isMemberOnline ? 'online' : 'offline'}`} style={{ width: '8px', height: '8px', border: '1px solid var(--bg-secondary)' }}></span>
                      </div>
                      <div style={{ fontSize: '13px' }}>
                        <div>{member.name}</div>
                        <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>@{member.username}</div>
                      </div>
                    </div>

                    <div className="flex align-center gap-sm">
                      {isMemberCreator && <span style={{ fontSize: '10px', color: 'var(--color-idle)', fontWeight: 'bold' }}>Creator</span>}
                      {isMemberAdmin && !isMemberCreator && <span style={{ fontSize: '10px', color: 'var(--brand)', fontWeight: 'bold' }}>Admin</span>}

                      {/* Admin controls over member */}
                      {isCurrentUserAdmin && member._id.toString() !== currentUser._id.toString() && (
                        <div style={{ position: 'relative' }}>
                          <button style={{ fontSize: '11px', color: 'var(--brand)' }}>Actions</button>
                          {/* simple action trigger bar */}
                          <div className="flex gap-sm" style={{ fontSize: '10px', marginTop: '2px' }}>
                            {isMemberAdmin ? (
                              isCurrentUserCreator && <button onClick={() => handleDemoteAdmin(member._id)} style={{ color: 'var(--text-danger)' }}>Demote</button>
                            ) : (
                              <button onClick={() => handlePromoteAdmin(member._id)} style={{ color: 'var(--color-online)' }}>Admin</button>
                            )}
                            <button onClick={() => handleRemoveMember(member._id)} style={{ color: 'var(--text-danger)' }}>Remove</button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="profile-panel-section" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <button className="btn btn-secondary" onClick={handleLeaveGroup} style={{ justifyContent: 'flex-start', color: 'var(--text-danger)' }}>
              <IoExit size={18} /> Leave Group
            </button>

            {isCurrentUserCreator && (
              <button className="btn btn-danger" onClick={handleDissolveGroup} style={{ justifyContent: 'flex-start' }}>
                <IoTrash size={18} /> Dissolve Group
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default UserProfilePanel;
