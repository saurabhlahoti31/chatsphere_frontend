import React, { useState, useEffect } from 'react';
import { useChat } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../api';
import Modal from '../common/Modal';
import { getMediaUrl } from '../../utils/media';
import { 
  IoChatbubbleEllipses, 
  IoPeople, 
  IoSettings, 
  IoLogOut, 
  IoSunny, 
  IoMoon, 
  IoAddCircle,
  IoPin,
  IoBookmark,
  IoStar,
  IoSearch,
  IoShield
} from 'react-icons/io5';
import { useNavigate } from 'react-router-dom';

const Sidebar = () => {
  const [activeTab, setActiveTab] = useState('chats'); // 'chats' or 'groups'
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modals state
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [isAddChatModalOpen, setIsAddChatModalOpen] = useState(false);
  const [searchUserQuery, setSearchUserQuery] = useState('');
  const [userSearchResults, setUserSearchResults] = useState([]);
  
  // Profile edit fields
  const { user: currentUser, updateProfile, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { isUserOnline } = useSocket();
  const { 
    chats, 
    groups, 
    activeChat, 
    selectChat, 
    loadChats, 
    loadGroups 
  } = useChat();

  const navigate = useNavigate();

  const [profileName, setProfileName] = useState(currentUser?.name || '');
  const [profileBio, setProfileBio] = useState(currentUser?.bio || '');
  const [profileStatus, setProfileStatus] = useState(currentUser?.status || 'online');
  const [profileCustomStatus, setProfileCustomStatus] = useState(currentUser?.customStatus || '');
  const [profileAvatarFile, setProfileAvatarFile] = useState(null);

  // Group creation fields
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [availableFriends, setAvailableFriends] = useState([]);
  const [groupImageFile, setGroupImageFile] = useState(null);

  // Trigger loads on mount
  useEffect(() => {
    loadChats();
    loadGroups();
  }, []);

  // Search users for new direct chat
  useEffect(() => {
    if (!searchUserQuery.trim()) {
      setUserSearchResults([]);
      return;
    }
    const delayDebounce = setTimeout(async () => {
      try {
        const res = await api.get(`/users?search=${searchUserQuery}`);
        if (res.data.success) {
          // Filter out current user
          const filtered = res.data.users.filter(u => u._id !== currentUser._id);
          setUserSearchResults(filtered);
        }
      } catch (err) {
        console.error('Error searching users:', err.message);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [searchUserQuery, currentUser]);

  const handleSelectUser = async (targetUser) => {
    await startNewDirectChat(targetUser);
    setIsAddChatModalOpen(false);
    setSearchUserQuery('');
  };

  // Sync profile details when currentUser loaded
  useEffect(() => {
    if (currentUser) {
      setProfileName(currentUser.name || '');
      setProfileBio(currentUser.bio || '');
      setProfileStatus(currentUser.status || 'online');
      setProfileCustomStatus(currentUser.customStatus || '');
    }
  }, [currentUser]);

  // Load available users for group creation
  useEffect(() => {
    if (isGroupModalOpen) {
      const fetchAvailableUsers = async () => {
        try {
          const res = await api.get('/users');
          if (res.data.success) {
            setAvailableFriends(res.data.users);
          }
        } catch (err) {
          console.error(err.message);
        }
      };
      fetchAvailableUsers();
    }
  }, [isGroupModalOpen]);

  // Profile Save
  const handleProfileSave = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('name', profileName);
    formData.append('bio', profileBio);
    formData.append('status', profileStatus);
    formData.append('customStatus', profileCustomStatus);
    if (profileAvatarFile) {
      formData.append('avatar', profileAvatarFile);
    }
    
    const res = await updateProfile(formData);
    if (res.success) {
      setIsProfileModalOpen(false);
      loadChats(); // refresh avatars in chat list
    }
  };

  // Group Create Submit
  const handleGroupCreateSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('groupName', newGroupName);
    formData.append('description', newGroupDesc);
    formData.append('members', JSON.stringify(selectedMembers));
    if (groupImageFile) {
      formData.append('groupImage', groupImageFile);
    }

    try {
      const res = await api.post('/groups', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.success) {
        setIsGroupModalOpen(false);
        setNewGroupName('');
        setNewGroupDesc('');
        setSelectedMembers([]);
        setGroupImageFile(null);
        loadGroups();
        selectChat(res.data.group);
      }
    } catch (err) {
      console.error(err.message);
    }
  };

  // Toggle member selection for group
  const handleToggleMember = (userId) => {
    if (selectedMembers.includes(userId)) {
      setSelectedMembers(prev => prev.filter(id => id !== userId));
    } else {
      setSelectedMembers(prev => [...prev, userId]);
    }
  };

  // Chat options actions: Pin/Archive/Favorite
  const handleTogglePin = async (e, chatId) => {
    e.stopPropagation();
    try {
      await api.put(`/chats/${chatId}/pin`);
      loadChats();
    } catch (err) {
      console.error(err.message);
    }
  };

  const handleToggleArchive = async (e, chatId) => {
    e.stopPropagation();
    try {
      await api.put(`/chats/${chatId}/archive`);
      loadChats();
    } catch (err) {
      console.error(err.message);
    }
  };

  const handleToggleFavorite = async (e, chatId) => {
    e.stopPropagation();
    try {
      await api.put(`/chats/${chatId}/favorite`);
      loadChats();
    } catch (err) {
      console.error(err.message);
    }
  };

  const startNewDirectChat = async (recipientUser) => {
    try {
      const res = await api.post('/chats', { recipientId: recipientUser._id });
      if (res.data.success) {
        loadChats();
        selectChat(res.data.chat);
        setSearchQuery('');
      }
    } catch (err) {
      console.error(err.message);
    }
  };

  // Filtering searches
  const filteredChats = chats.filter(chat => {
    const name = chat.recipient?.name || '';
    const username = chat.recipient?.username || '';
    const matchesSearch = name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          username.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch && !chat.isArchived;
  });

  const filteredGroups = groups.filter(g => 
    g.groupName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Split chats into pinned/favorites vs normal active chats
  const pinnedChats = filteredChats.filter(c => c.isPinned);
  const favoriteChats = filteredChats.filter(c => c.isFavorite && !c.isPinned);
  const normalChats = filteredChats.filter(c => !c.isPinned && !c.isFavorite);

  return (
    <div className="sidebar">
      {/* Search Header */}
      <div className="sidebar-header">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          ChatSphere
        </h2>
        {currentUser?.role === 'admin' && (
          <button onClick={() => navigate('/admin')} title="Admin Panel" style={{ color: 'var(--brand)' }}>
            <IoShield size={20} />
          </button>
        )}
      </div>

      {/* Search Box */}
      <div style={{ padding: '8px 12px', position: 'relative' }}>
        <input 
          type="text" 
          placeholder="Search chats, groups..." 
          className="input-field" 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ paddingLeft: '36px', height: '36px' }}
        />
        <IoSearch size={18} style={{ position: 'absolute', left: '22px', top: '17px', color: 'var(--text-muted)' }} />
      </div>

      {/* Tabs */}
      <div className="sidebar-nav-tabs">
        <div 
          className={`sidebar-tab ${activeTab === 'chats' ? 'active' : ''}`}
          onClick={() => setActiveTab('chats')}
        >
          <IoChatbubbleEllipses size={16} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
          Chats
        </div>
        <div 
          className={`sidebar-tab ${activeTab === 'groups' ? 'active' : ''}`}
          onClick={() => setActiveTab('groups')}
        >
          <IoPeople size={16} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
          Groups
        </div>
      </div>

      {/* Sidebar List */}
      <div className="sidebar-list">
        {activeTab === 'chats' ? (
          <>
            {/* Search results trigger directly starting a chat */}
            {searchQuery && filteredChats.length === 0 && (
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', padding: '12px' }}>
                No active conversations found. 
              </div>
            )}

            {/* Pinned Chats */}
            {pinnedChats.length > 0 && (
              <div style={{ marginBottom: '12px' }}>
                <div style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase', paddingLeft: '8px', marginBottom: '4px' }}>
                  <IoPin size={10} style={{ marginRight: '4px' }} /> Pinned
                </div>
                {pinnedChats.map(chat => renderChatItem(chat))}
              </div>
            )}

            {/* Favorites */}
            {favoriteChats.length > 0 && (
              <div style={{ marginBottom: '12px' }}>
                <div style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase', paddingLeft: '8px', marginBottom: '4px' }}>
                  <IoStar size={10} style={{ marginRight: '4px' }} /> Favorites
                </div>
                {favoriteChats.map(chat => renderChatItem(chat))}
              </div>
            )}

            {/* Active Direct Chats */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 8px 4px 8px', marginBottom: '4px' }}>
                <span style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Direct Messages</span>
                <button onClick={() => setIsAddChatModalOpen(true)} title="Add User for Chat" style={{ color: 'var(--brand)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                  <IoAddCircle size={18} />
                </button>
              </div>
              {normalChats.length === 0 && pinnedChats.length === 0 && favoriteChats.length === 0 && (
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', padding: '12px 0' }}>
                  No active direct chats.
                </div>
              )}
              {normalChats.map(chat => renderChatItem(chat))}
            </div>
          </>
        ) : (
          /* Groups List Tab */
          <div>
            <div style={{ display: 'flex', justifyContent: 'between', alignItems: 'center', padding: '0 8px 4px 8px' }}>
              <span style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Channels</span>
              <button onClick={() => setIsGroupModalOpen(true)} title="Create Group" style={{ color: 'var(--brand)' }}>
                <IoAddCircle size={18} />
              </button>
            </div>

            {filteredGroups.map(group => {
              const isActive = activeChat && activeChat._id === group._id;
              return (
                <div 
                  key={group._id} 
                  className={`sidebar-item ${isActive ? 'active' : ''}`}
                  onClick={() => selectChat(group)}
                >
                  <div className="avatar-wrapper">
                    {group.groupImage ? (
                      <img src={getMediaUrl(group.groupImage)} alt={group.groupName} className="avatar" />
                    ) : (
                      <div className="avatar">{group.groupName[0]}</div>
                    )}
                  </div>
                  <div className="sidebar-item-details">
                    <div className="sidebar-item-title">
                      <span>{group.groupName}</span>
                      <span className="sidebar-item-sub" style={{ fontSize: '10px' }}>
                        {group.lastMessage ? new Date(group.lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>
                    <div className="sidebar-item-sub">
                      {group.lastMessage ? `${group.lastMessage.sender.name}: ${group.lastMessage.message}` : group.description || 'No description'}
                    </div>
                  </div>
                  {group.unreadCount > 0 && (
                    <span className="unread-badge">{group.unreadCount}</span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* User Footer Panel */}
      <div className="sidebar-footer">
        <div className="user-profile-meta" onClick={() => setIsProfileModalOpen(true)} style={{ cursor: 'pointer' }}>
          <div className="avatar-wrapper">
            {currentUser?.avatar ? (
              <img src={getMediaUrl(currentUser.avatar)} alt={currentUser.name} className="avatar" />
            ) : (
              <div className="avatar">{currentUser?.name?.[0]}</div>
            )}
            <span className={`status-indicator ${currentUser?.status || 'online'}`}></span>
          </div>
          <div className="user-profile-text">
            <div className="user-profile-name">{currentUser?.name}</div>
            <div className="user-profile-tag">@{currentUser?.username}</div>
          </div>
        </div>

        <div className="footer-controls">
          <button onClick={toggleTheme} title="Toggle Dark/Light Mode">
            {theme === 'dark' ? <IoSunny size={18} /> : <IoMoon size={18} />}
          </button>
          <button onClick={() => setIsProfileModalOpen(true)} title="Profile Settings">
            <IoSettings size={18} />
          </button>
          <button onClick={logout} title="Log Out" style={{ color: 'var(--text-danger)' }}>
            <IoLogOut size={18} />
          </button>
        </div>
      </div>

      {/* ==========================================
         Profile settings Modal
         ========================================== */}
      <Modal 
        isOpen={isProfileModalOpen} 
        onClose={() => setIsProfileModalOpen(false)}
        title="User Settings"
      >
        <form onSubmit={handleProfileSave} className="flex-col gap-md" style={{ color: 'var(--text-normal)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '16px' }}>
            <div className="avatar-wrapper" style={{ margin: '0 auto 12px auto' }}>
              {profileAvatarFile ? (
                <img src={URL.createObjectURL(profileAvatarFile)} alt="Preview" className="avatar" style={{ width: '80px', height: '80px' }} />
              ) : currentUser?.avatar ? (
                <img src={getMediaUrl(currentUser.avatar)} alt={currentUser.name} className="avatar" style={{ width: '80px', height: '80px' }} />
              ) : (
                <div className="avatar" style={{ width: '80px', height: '80px', fontSize: '28px' }}>{currentUser?.name?.[0]}</div>
              )}
            </div>
            <input 
              type="file" 
              accept="image/*" 
              onChange={(e) => setProfileAvatarFile(e.target.files[0])}
              style={{ fontSize: '12px' }}
            />
          </div>

          <div className="flex-col gap-sm">
            <label style={{ fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Display Name</label>
            <input 
              type="text" 
              className="input-field" 
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              required
            />
          </div>

          <div className="flex-col gap-sm">
            <label style={{ fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Bio</label>
            <textarea 
              className="input-field" 
              value={profileBio}
              onChange={(e) => setProfileBio(e.target.value)}
              placeholder="Tell us about yourself..."
              style={{ height: '80px', resize: 'none' }}
            />
          </div>

          <div className="flex-col gap-sm">
            <label style={{ fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Online Status</label>
            <select 
              className="input-field" 
              value={profileStatus}
              onChange={(e) => setProfileStatus(e.target.value)}
            >
              <option value="online">Online</option>
              <option value="idle">Idle</option>
              <option value="dnd">Do Not Disturb</option>
              <option value="offline">Offline / Invisible</option>
            </select>
          </div>

          <div className="flex-col gap-sm">
            <label style={{ fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Custom Status message</label>
            <input 
              type="text" 
              className="input-field" 
              value={profileCustomStatus}
              onChange={(e) => setProfileCustomStatus(e.target.value)}
              placeholder="What is on your mind?"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsProfileModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Changes</button>
          </div>
        </form>
      </Modal>

      {/* ==========================================
         Create Group Modal
         ========================================== */}
      <Modal 
        isOpen={isGroupModalOpen} 
        onClose={() => setIsGroupModalOpen(false)}
        title="Create Group Channel"
      >
        <form onSubmit={handleGroupCreateSubmit} className="flex-col gap-md" style={{ color: 'var(--text-normal)' }}>
          <div className="flex-col gap-sm">
            <label style={{ fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Group Name</label>
            <input 
              type="text" 
              className="input-field" 
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder="Awesome Channel"
              required
            />
          </div>

          <div className="flex-col gap-sm">
            <label style={{ fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Description</label>
            <input 
              type="text" 
              className="input-field" 
              value={newGroupDesc}
              onChange={(e) => setNewGroupDesc(e.target.value)}
              placeholder="What is this channel about?"
            />
          </div>

          <div className="flex-col gap-sm">
            <label style={{ fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Group Avatar</label>
            <input 
              type="file" 
              accept="image/*" 
              onChange={(e) => setGroupImageFile(e.target.files[0])}
            />
          </div>

          <div className="flex-col gap-sm">
            <label style={{ fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Select Members</label>
            <div style={{ maxHeight: '160px', overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', padding: '8px' }}>
              {availableFriends.length === 0 ? (
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center' }}>No users available. Try adding demo users.</div>
              ) : (
                availableFriends.map(friend => (
                  <div 
                    key={friend._id} 
                    onClick={() => handleToggleMember(friend._id)}
                    style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      padding: '6px', 
                      borderRadius: 'var(--border-radius-sm)', 
                      cursor: 'pointer',
                      backgroundColor: selectedMembers.includes(friend._id) ? 'var(--bg-modifier-hover)' : 'transparent',
                      marginBottom: '2px'
                    }}
                  >
                    <input 
                      type="checkbox" 
                      checked={selectedMembers.includes(friend._id)}
                      readOnly
                      style={{ marginRight: '8px' }}
                    />
                    <div style={{ fontSize: '13px' }}>
                      <strong>{friend.name}</strong> (@{friend.username})
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsGroupModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={selectedMembers.length === 0}>Create Group</button>
          </div>
        </form>
      </Modal>

      {/* ==========================================
         Start Chat / Add User Modal
         ========================================== */}
      <Modal 
        isOpen={isAddChatModalOpen} 
        onClose={() => { setIsAddChatModalOpen(false); setSearchUserQuery(''); }}
        title="Start a Conversation"
      >
        <div className="flex-col gap-md" style={{ color: 'var(--text-normal)' }}>
          <div className="flex-col gap-sm">
            <label style={{ fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Search User</label>
            <input 
              type="text" 
              className="input-field" 
              value={searchUserQuery}
              onChange={(e) => setSearchUserQuery(e.target.value)}
              placeholder="Search by name or @username..."
              autoFocus
            />
          </div>

          <div style={{ maxHeight: '250px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {searchUserQuery && userSearchResults.length === 0 ? (
              <div style={{ fontSize: '13px', color: 'var(--text-muted)', textAlign: 'center', padding: '12px' }}>No users found matching "{searchUserQuery}"</div>
            ) : (
              userSearchResults.map(user => (
                <div 
                  key={user._id} 
                  onClick={() => handleSelectUser(user)}
                  className="flex align-center justify-between"
                  style={{ 
                    padding: '8px', 
                    borderRadius: 'var(--border-radius-md)', 
                    cursor: 'pointer',
                    backgroundColor: 'var(--bg-secondary)',
                    transition: 'background-color 0.2s',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-modifier-hover)'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-secondary)'}
                >
                  <div className="flex align-center">
                    <div className="avatar-wrapper" style={{ marginRight: '10px' }}>
                      {user.avatar ? (
                        <img src={getMediaUrl(user.avatar)} alt={user.name} className="avatar" style={{ width: '32px', height: '32px' }} />
                      ) : (
                        <div className="avatar" style={{ width: '32px', height: '32px', fontSize: '13px' }}>{user.name[0]}</div>
                      )}
                      <span className={`status-indicator ${isUserOnline(user._id) ? 'online' : 'offline'}`} style={{ width: '8px', height: '8px' }}></span>
                    </div>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: '500' }}>{user.name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>@{user.username}</div>
                    </div>
                  </div>
                  <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '12px' }}>Chat</button>
                </div>
              ))
            )}
          </div>
        </div>
      </Modal>
    </div>
  );

  // Helper render for single direct chat list item
  function renderChatItem(chat) {
    const isActive = activeChat && activeChat._id === chat._id;
    const isOnline = isUserOnline(chat.recipient?._id);

    return (
      <div 
        key={chat._id} 
        className={`sidebar-item ${isActive ? 'active' : ''}`}
        onClick={() => selectChat(chat)}
        style={{ group: 'item' }}
      >
        <div className="avatar-wrapper">
          {chat.recipient?.avatar ? (
            <img src={getMediaUrl(chat.recipient.avatar)} alt={chat.recipient.name} className="avatar" />
          ) : (
            <div className="avatar">{chat.recipient?.name?.[0]}</div>
          )}
          <span className={`status-indicator ${isOnline ? 'online' : 'offline'}`}></span>
        </div>
        
        <div className="sidebar-item-details">
          <div className="sidebar-item-title">
            <span>{chat.recipient?.name}</span>
            <span className="sidebar-item-sub" style={{ fontSize: '10px' }}>
              {chat.lastMessage ? new Date(chat.lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
            </span>
          </div>
          <div className="sidebar-item-sub">
            {chat.lastMessage ? (
              chat.lastMessage.deleted ? 'This message was deleted' : chat.lastMessage.message || 'Media attachment'
            ) : chat.recipient?.customStatus || 'Start chatting'}
          </div>
        </div>

        {chat.unreadCount > 0 && (
          <span className="unread-badge">{chat.unreadCount}</span>
        )}

        {/* Hover Option Overlay to Pin/Favorite/Archive */}
        <div className="flex gap-sm hover-options" style={{ 
          position: 'absolute', 
          right: '8px', 
          top: '50%', 
          transform: 'translateY(-50%)', 
          backgroundColor: 'var(--bg-secondary)', 
          padding: '4px', 
          borderRadius: '4px',
          display: 'none',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <button onClick={(e) => handleTogglePin(e, chat._id)} title={chat.isPinned ? 'Unpin' : 'Pin'} style={{ color: chat.isPinned ? 'var(--brand)' : 'inherit' }}><IoPin size={12} /></button>
          <button onClick={(e) => handleToggleFavorite(e, chat._id)} title={chat.isFavorite ? 'Remove Favorite' : 'Favorite'} style={{ color: chat.isFavorite ? 'var(--color-idle)' : 'inherit' }}><IoStar size={12} /></button>
          <button onClick={(e) => handleToggleArchive(e, chat._id)} title="Archive"><IoBookmark size={12} /></button>
        </div>

        {/* Add standard CSS injection for hover actions */}
        <style dangerouslySetInnerHTML={{__html: `
          .sidebar-item:hover .hover-options {
            display: flex !important;
          }
        `}} />
      </div>
    );
  }
};

export default Sidebar;
