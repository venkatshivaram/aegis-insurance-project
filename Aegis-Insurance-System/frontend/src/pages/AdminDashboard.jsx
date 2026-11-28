import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MOCK_EMPLOYEES } from '../mockData';

export default function AdminDashboard({ currentUser, onLogout }) {
  const navigate = useNavigate();
  const employee = MOCK_EMPLOYEES['2400030001'];

  const PRIORITY_RANK = { URGENT: 4, HIGH: 3, NORMAL: 2, LOW: 1, Urgent: 4, High: 3, Normal: 2, Low: 1 };
  const CATEGORY_RANK = {
    MEDICAL: 6, EMERGENCY: 6, SURGERY: 6,
    PERSONAL_ACCIDENT: 5, OUTPATIENT: 5, DENTAL: 5, VISION: 5,
    COLLISION: 4, ROAD_DAMAGE: 4, THEFT: 4,
    FIRE_DAMAGE: 3, WATER_DAMAGE: 3, WIND_DAMAGE: 3, THEFT_PROPERTY: 3, STRUCTURAL: 3,
    TRAVEL: 2, CARGO: 2, MARINE: 2, LIABILITY: 2,
    OTHER: 1
  };

  const sortByPriorityQueue = (claims) =>
    [...claims].sort((a, b) => {
      const cDiff = (CATEGORY_RANK[b.category] || 1) - (CATEGORY_RANK[a.category] || 1);
      if (cDiff !== 0) return cDiff;
      const pDiff = (PRIORITY_RANK[b.priority] || 2) - (PRIORITY_RANK[a.priority] || 2);
      if (pDiff !== 0) return pDiff;
      const aDate = a.slaDueDate || a.submissionDate || '';
      const bDate = b.slaDueDate || b.submissionDate || '';
      return aDate.localeCompare(bDate);
    });

  const getPriorityBadgeStyle = (priority) => {
    const p = String(priority || 'NORMAL').toUpperCase();
    switch (p) {
      case 'URGENT':
        return { backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca' };
      case 'HIGH':
        return { backgroundColor: '#fffbeb', color: '#b45309', border: '1px solid #fde68a' };
      case 'LOW':
        return { backgroundColor: '#f8fafc', color: '#475569', border: '1px solid #cbd5e1' };
      default:
        return { backgroundColor: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe' };
    }
  };

  const formatAmount = (amount) => {
    if (amount == null) return '—';
    return '$' + Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const formatLabel = (val) => {
    if (!val) return '—';
    return String(val).toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  };

  const [activeTab, setActiveTab] = useState('Dashboard');
  const [pendingClaims, setPendingClaims] = useState([]);
  const [allClaims, setAllClaims] = useState([]);
  const [policiesList, setPoliciesList] = useState([]);
  const [pendingReports] = useState(employee.pendingReports);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [selectedClaimForReview, setSelectedClaimForReview] = useState(null);
  const [reviewNote, setReviewNote] = useState('');
  const [reviewSuccessMessage, setReviewSuccessMessage] = useState('');
  const [adjudicating, setAdjudicating] = useState(false);

  // Create Policy modal state
  const [showCreatePolicyModal, setShowCreatePolicyModal] = useState(false);
  const [creatingPolicy, setCreatingPolicy] = useState(false);
  const [policyMessage, setPolicyMessage] = useState('');
  const [newPolicy, setNewPolicy] = useState({
    policyName: '',
    category: 'HEALTH',
    customerId: '1',
    coverageAmount: '',
    deductibleAmount: '500',
    premiumAmount: '',
    premiumFrequency: 'MONTHLY',
    networkName: 'Global PPO Preferred',
    startDate: new Date().toISOString().split('T')[0],
    expiryDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
    description: ''
  });

  const [stats, setStats] = useState({
    totalClaims: 0,
    pendingClaims: 0,
    approvedClaims: 0,
    rejectedClaims: 0,
    pendingReports: employee.stats.pendingReports
  });

  const authHeaders = () => ({
    Authorization: `Bearer ${currentUser?.token || ''}`,
    'Content-Type': 'application/json'
  });

  const loadAdminData = async () => {
    if (!currentUser?.token) {
      setApiError('Please log in as an administrator.');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setApiError('');

      let claimsRes = await fetch('/api/claims/queue', { headers: authHeaders() });
      if (!claimsRes.ok) {
        claimsRes = await fetch('/api/claims', { headers: authHeaders() });
      }
      const policiesRes = await fetch('/api/policies', { headers: authHeaders() });

      if (!claimsRes.ok) throw new Error('Unable to load claims from claim-service.');
      if (!policiesRes.ok) throw new Error('Unable to load policies from policy-service.');

      const claimsData = await claimsRes.json();
      const policiesData = await policiesRes.json();

      const sortedAll = sortByPriorityQueue(Array.isArray(claimsData) ? claimsData : []);
      const pending = sortedAll.filter((c) => c.status === 'SUBMITTED' || c.status === 'UNDER_REVIEW');

      setAllClaims(sortedAll);
      setPendingClaims(pending);
      setPoliciesList(Array.isArray(policiesData) ? policiesData : []);

      setStats({
        totalClaims: sortedAll.length,
        pendingClaims: pending.length,
        approvedClaims: sortedAll.filter((c) => c.status === 'APPROVED' || c.status === 'SETTLED').length,
        rejectedClaims: sortedAll.filter((c) => c.status === 'REJECTED').length,
        pendingReports: employee.stats.pendingReports
      });
    } catch (err) {
      setApiError(err.message || 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [currentUser?.token]);

  const handleLogout = () => {
    if (onLogout) onLogout();
    navigate('/');
  };

  const openReviewModal = (claim) => {
    setSelectedClaimForReview(claim);
    setReviewNote('');
    setReviewSuccessMessage('');
  };

  const closeReviewModal = () => {
    setSelectedClaimForReview(null);
  };

  const handleDecision = async (decision) => {
    if (!selectedClaimForReview || !currentUser?.token) return;

    const targetStatus = decision === 'Approved' ? 'APPROVED' : 'REJECTED';
    try {
      setAdjudicating(true);
      const res = await fetch(`/api/claims/${selectedClaimForReview.id}/adjudicate`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({
          status: targetStatus,
          approvedAmount: targetStatus === 'APPROVED' ? Number(selectedClaimForReview.claimedAmount || 0) : 0,
          rejectionReason: targetStatus === 'REJECTED' ? (reviewNote || 'Rejected by underwriter') : null,
          stage: targetStatus === 'APPROVED' ? 'Settlement Issued' : 'Claim Closed - Rejected',
          resolutionDate: new Date().toISOString().split('T')[0]
        })
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || 'Failed to adjudicate claim.');
      }

      setReviewSuccessMessage(`Claim ${selectedClaimForReview.claimNumber || selectedClaimForReview.id} has been ${targetStatus}!`);
      await loadAdminData();
      setTimeout(() => {
        closeReviewModal();
      }, 1000);
    } catch (err) {
      alert(err.message || 'Unable to adjudicate claim.');
    } finally {
      setAdjudicating(false);
    }
  };

  const handleCreatePolicy = async (e) => {
    e.preventDefault();
    if (!currentUser?.token) return;

    try {
      setCreatingPolicy(true);
      setPolicyMessage('');
      const res = await fetch('/api/policies', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          policyName: newPolicy.policyName,
          category: newPolicy.category,
          customerId: Number(newPolicy.customerId),
          coverageAmount: Number(newPolicy.coverageAmount),
          deductibleAmount: Number(newPolicy.deductibleAmount || 0),
          premiumAmount: Number(newPolicy.premiumAmount),
          premiumFrequency: newPolicy.premiumFrequency,
          networkName: newPolicy.networkName,
          startDate: newPolicy.startDate,
          expiryDate: newPolicy.expiryDate,
          description: newPolicy.description
        })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to create policy.');
      }

      setPolicyMessage('Policy created successfully!');
      setNewPolicy({
        policyName: '',
        category: 'HEALTH',
        customerId: '1',
        coverageAmount: '',
        deductibleAmount: '500',
        premiumAmount: '',
        premiumFrequency: 'MONTHLY',
        networkName: 'Global PPO Preferred',
        startDate: new Date().toISOString().split('T')[0],
        expiryDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
        description: ''
      });
      await loadAdminData();
      setTimeout(() => {
        setShowCreatePolicyModal(false);
        setPolicyMessage('');
      }, 1000);
    } catch (err) {
      alert(err.message || 'Unable to create policy.');
    } finally {
      setCreatingPolicy(false);
    }
  };

  return (
    <div className="dashboard-layout">
      {/* SIDEBAR */}
      <aside className="dashboard-sidebar">
        <div className="sidebar-header">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
          </svg>
          <div>
            <div className="brand-title">AEGIS ASSURANCE</div>
            <div className="portal-badge">Employee / Admin Portal</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <button
            className={`sidebar-nav-item ${activeTab === 'Dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('Dashboard')}
          >
            <span>📊</span> Dashboard
          </button>
          <button
            className={`sidebar-nav-item ${activeTab === 'Pending Claims' ? 'active' : ''}`}
            onClick={() => setActiveTab('Pending Claims')}
          >
            <span>⏳</span> Pending Claims ({pendingClaims.length})
          </button>
          <button
            className={`sidebar-nav-item ${activeTab === 'All Claims' ? 'active' : ''}`}
            onClick={() => setActiveTab('All Claims')}
          >
            <span>📑</span> All Claims
          </button>
          <button
            className={`sidebar-nav-item ${activeTab === 'Policy Verification' ? 'active' : ''}`}
            onClick={() => setActiveTab('Policy Verification')}
          >
            <span>🛡️</span> Policy Verification
          </button>
          <button
            className={`sidebar-nav-item ${activeTab === 'Claim Review' ? 'active' : ''}`}
            onClick={() => setActiveTab('Claim Review')}
          >
            <span>🔍</span> Claim Review
          </button>
          <button
            className={`sidebar-nav-item ${activeTab === 'Reports' ? 'active' : ''}`}
            onClick={() => setActiveTab('Reports')}
          >
            <span>📈</span> Reports ({stats.pendingReports})
          </button>
          <button
            className={`sidebar-nav-item ${activeTab === 'Profile' ? 'active' : ''}`}
            onClick={() => setActiveTab('Profile')}
          >
            <span>👤</span> Profile
          </button>
        </nav>

        <div className="sidebar-footer">
          <button
            id="admin-logout-btn"
            className="sidebar-nav-item logout"
            onClick={handleLogout}
          >
            <span>🚪</span> Logout
          </button>
        </div>
      </aside>

      {/* MAIN VIEW */}
      <main className="dashboard-main">
        {/* TOPBAR */}
        <header className="dashboard-topbar">
          <div className="topbar-left">
            <h2>{activeTab}</h2>
          </div>
          <div className="topbar-right">
            <button onClick={loadAdminData} className="btn btn-secondary btn-sm" disabled={loading}>
              {loading ? 'Refreshing...' : '↻ Refresh'}
            </button>
            <div className="user-profile-badge">
              <div className="avatar" style={{ backgroundColor: '#134074', color: '#ffffff' }}>
                {(currentUser?.name || employee.name).slice(0, 2).toUpperCase()}
              </div>
              <div className="user-meta">
                <div className="user-name">{currentUser?.name || employee.name}</div>
                <div className="user-role">{employee.role} | ID: {currentUser?.id || employee.id}</div>
              </div>
            </div>
            <button onClick={handleLogout} className="btn btn-secondary btn-sm">
              Logout
            </button>
          </div>
        </header>

        {/* CONTENT AREA */}
        <div className="dashboard-content">
          {apiError && (
            <div className="badge badge-rejected" style={{ display: 'block', padding: '12px 16px', marginBottom: '20px', fontSize: '0.9rem' }}>
              ⚠️ {apiError}
            </div>
          )}
          {/* 1. DASHBOARD VIEW */}
          {activeTab === 'Dashboard' && (
            <div>
              {/* Officer Header Banner */}
              <div style={{
                background: 'linear-gradient(135deg, #06182c 0%, #0b2545 100%)',
                color: '#ffffff',
                padding: '24px 28px',
                borderRadius: '14px',
                marginBottom: '28px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '16px'
              }}>
                <div>
                  <h3 style={{ fontSize: '1.45rem', fontWeight: '800', marginBottom: '4px' }}>
                    {employee.name} — Adjudication Workspace
                  </h3>
                  <p style={{ color: '#cbd5e1', fontSize: '0.9rem' }}>
                    Employee ID: <strong style={{ color: '#93c5fd' }}>{employee.id}</strong> | Role: <strong style={{ color: '#ffffff' }}>{employee.role}</strong> | {employee.department}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    onClick={() => setShowCreatePolicyModal(true)}
                    className="btn btn-secondary"
                  >
                    + Create Policy
                  </button>
                  <button
                    onClick={() => setActiveTab('Pending Claims')}
                    className="btn btn-primary"
                    style={{ backgroundColor: '#2563eb', borderColor: '#2563eb' }}
                  >
                    Review Pending Claims ({pendingClaims.length}) →
                  </button>
                </div>
              </div>

              {/* METRICS ROW (Total, pending, approved, rejected, pending reports) */}
              <div className="metrics-row" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
                <div className="metric-card">
                  <div className="metric-header">
                    <span className="metric-title">Total Claims</span>
                    <span className="metric-icon" style={{ background: '#f1f5f9', color: '#0b2545' }}>📑</span>
                  </div>
                  <div className="metric-val">{stats.totalClaims}</div>
                  <div className="metric-sub">Total claims recorded</div>
                </div>

                <div className="metric-card" style={{ borderColor: '#fde68a' }}>
                  <div className="metric-header">
                    <span className="metric-title">Pending Claims</span>
                    <span className="metric-icon" style={{ background: '#fffbeb', color: '#b45309' }}>⏳</span>
                  </div>
                  <div className="metric-val" style={{ color: '#b45309' }}>{stats.pendingClaims}</div>
                  <div className="metric-sub">Requires officer review</div>
                </div>

                <div className="metric-card" style={{ borderColor: '#a7f3d0' }}>
                  <div className="metric-header">
                    <span className="metric-title">Approved Claims</span>
                    <span className="metric-icon" style={{ background: '#ecfdf5', color: '#047857' }}>✅</span>
                  </div>
                  <div className="metric-val" style={{ color: '#047857' }}>{stats.approvedClaims}</div>
                  <div className="metric-sub">Settled & disbursed</div>
                </div>

                <div className="metric-card" style={{ borderColor: '#fecaca' }}>
                  <div className="metric-header">
                    <span className="metric-title">Rejected Claims</span>
                    <span className="metric-icon" style={{ background: '#fef2f2', color: '#b91c1c' }}>❌</span>
                  </div>
                  <div className="metric-val" style={{ color: '#b91c1c' }}>{stats.rejectedClaims}</div>
                  <div className="metric-sub">Liability denied / ineligible</div>
                </div>

                <div className="metric-card" style={{ borderColor: '#bfdbfe' }}>
                  <div className="metric-header">
                    <span className="metric-title">Pending Reports</span>
                    <span className="metric-icon" style={{ background: '#eff6ff', color: '#1d4ed8' }}>📊</span>
                  </div>
                  <div className="metric-val" style={{ color: '#1d4ed8' }}>{stats.pendingReports}</div>
                  <div className="metric-sub">Audits & compliance due</div>
                </div>
              </div>

              {/* ACTION REQUIRED: PENDING CLAIMS TABLE */}
              <div className="panel-card">
                <div className="panel-header">
                  <div>
                    <h3 className="panel-title">Urgent Adjudication Queue</h3>
                    <p style={{ fontSize: '0.825rem', color: '#64748b' }}>
                      Claims awaiting underwriter review and settlement validation
                    </p>
                  </div>
                  <button onClick={() => setActiveTab('Pending Claims')} className="btn btn-secondary btn-sm">
                    View Full Queue →
                  </button>
                </div>
                <div className="data-table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Claim Ref</th>
                        <th>Customer ID</th>
                        <th>Insurance Type</th>
                        <th>Policy</th>
                        <th>Claimed Amount</th>
                        <th>Submitted / SLA</th>
                        <th>Priority</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingClaims.length === 0 ? (
                        <tr>
                          <td colSpan="8" style={{ textAlign: 'center', color: '#64748b', padding: '24px' }}>
                            No pending claims in the queue.
                          </td>
                        </tr>
                      ) : pendingClaims.map((claim) => (
                        <tr key={claim.id}>
                          <td style={{ fontWeight: '700', color: '#0b2545' }}>{claim.claimNumber || `CLM-${claim.id}`}</td>
                          <td>Customer #{claim.customerId}</td>
                          <td><strong>{formatLabel(claim.category)}</strong></td>
                          <td>{claim.policyNumber || `Policy #${claim.policyId}`}</td>
                          <td style={{ fontWeight: '700', color: '#0b2545' }}>{formatAmount(claim.claimedAmount)}</td>
                          <td style={{ color: '#64748b', fontSize: '0.85rem' }}>
                            <div>{claim.submissionDate || '—'}</div>
                            {claim.slaDueDate && <div style={{ color: '#b45309', fontSize: '0.75rem' }}>SLA: {claim.slaDueDate}</div>}
                          </td>
                          <td>
                            <span className="badge" style={getPriorityBadgeStyle(claim.priority)}>
                              {claim.priority}
                            </span>
                          </td>
                          <td>
                            <button
                              onClick={() => openReviewModal(claim)}
                              className="btn btn-primary btn-sm"
                            >
                              Review
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* PENDING REPORTS SUMMARY */}
              <div className="panel-card">
                <div className="panel-header">
                  <h3 className="panel-title">Pending Actuarial & Compliance Reports ({pendingReports.length})</h3>
                  <button onClick={() => setActiveTab('Reports')} className="btn btn-secondary btn-sm">
                    View All Reports →
                  </button>
                </div>
                <div className="data-table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Report Code</th>
                        <th>Report Title</th>
                        <th>Department</th>
                        <th>Deadline</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingReports.slice(0, 3).map((rep) => (
                        <tr key={rep.id}>
                          <td style={{ fontWeight: '700', color: '#134074' }}>{rep.id}</td>
                          <td>{rep.title}</td>
                          <td>{rep.department}</td>
                          <td style={{ color: '#b45309', fontWeight: '600' }}>{rep.deadline}</td>
                          <td>
                            <span className="badge badge-pending">{rep.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 2. PENDING CLAIMS VIEW */}
          {activeTab === 'Pending Claims' && (
            <div className="panel-card">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">Pending Claims for Officer Review ({pendingClaims.length})</h3>
                  <p style={{ fontSize: '0.85rem', color: '#64748b' }}>
                    Evaluate evidence, policy coverage limits, and approve or reject claims.
                  </p>
                </div>
                <span className="badge badge-pending">{pendingClaims.length} Awaiting Review</span>
              </div>
              <div className="data-table-wrapper">
                {pendingClaims.length === 0 ? (
                  <div style={{ padding: '48px', textAlign: 'center', color: '#64748b' }}>
                    <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🎉</div>
                    <h4>All pending claims have been adjudicated!</h4>
                    <p style={{ fontSize: '0.9rem' }}>No further actions required in the queue.</p>
                  </div>
                ) : (
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Claim Ref</th>
                        <th>Customer ID</th>
                        <th>Policy</th>
                        <th>Amount</th>
                        <th>Date Filed / SLA</th>
                        <th>Category & Summary</th>
                        <th>Priority</th>
                        <th>Adjudication</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingClaims.map((claim) => (
                        <tr key={claim.id}>
                          <td style={{ fontWeight: '800', color: '#0b2545' }}>{claim.claimNumber || `CLM-${claim.id}`}</td>
                          <td>
                            <div style={{ fontWeight: '700' }}>Customer #{claim.customerId}</div>
                            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{claim.stage || 'Initial Review'}</div>
                          </td>
                          <td>
                            <div>{claim.policyNumber || `Policy #${claim.policyId}`}</div>
                            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>ID: {claim.policyId}</div>
                          </td>
                          <td style={{ fontWeight: '700', fontSize: '0.95rem' }}>{formatAmount(claim.claimedAmount)}</td>
                          <td style={{ color: '#64748b', fontSize: '0.85rem' }}>
                            <div>{claim.submissionDate || '—'}</div>
                            {claim.slaDueDate && <div style={{ color: '#b45309', fontSize: '0.75rem' }}>SLA: {claim.slaDueDate}</div>}
                          </td>
                          <td style={{ maxWidth: '280px' }}>
                            <div style={{ fontWeight: '600', color: '#0f172a' }}>{formatLabel(claim.category)}</div>
                            <div style={{ fontSize: '0.825rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {claim.description}
                            </div>
                          </td>
                          <td>
                            <span className="badge" style={getPriorityBadgeStyle(claim.priority)}>
                              {claim.priority}
                            </span>
                          </td>
                          <td>
                            <button
                              onClick={() => openReviewModal(claim)}
                              className="btn btn-primary btn-sm"
                            >
                              Review
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* 3. ALL CLAIMS VIEW */}
          {activeTab === 'All Claims' && (
            <div className="panel-card">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">Master Claims Ledger</h3>
                  <p style={{ fontSize: '0.85rem', color: '#64748b' }}>Comprehensive repository of all historical and current filings</p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button onClick={() => alert('Exporting claims ledger as CSV...')} className="btn btn-secondary btn-sm">
                    ⬇️ Export CSV
                  </button>
                </div>
              </div>
              <div className="data-table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Claim Ref</th>
                      <th>Customer ID</th>
                      <th>Policy & Category</th>
                      <th>Claim Amount</th>
                      <th>Priority</th>
                      <th>Date Filed</th>
                      <th>Adjudication Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allClaims.length === 0 ? (
                      <tr>
                        <td colSpan="7" style={{ textAlign: 'center', color: '#64748b', padding: '24px' }}>
                          No claims found.
                        </td>
                      </tr>
                    ) : allClaims.map((claim) => (
                      <tr key={claim.id}>
                        <td style={{ fontWeight: '700', color: '#0b2545' }}>{claim.claimNumber || `CLM-${claim.id}`}</td>
                        <td>Customer #{claim.customerId}</td>
                        <td>{claim.policyNumber || `Policy #${claim.policyId}`} • {formatLabel(claim.category)}</td>
                        <td style={{ fontWeight: '600' }}>{formatAmount(claim.claimedAmount)}</td>
                        <td>
                          <span className="badge" style={getPriorityBadgeStyle(claim.priority)}>
                            {claim.priority}
                          </span>
                        </td>
                        <td style={{ color: '#64748b' }}>{claim.submissionDate || '—'}</td>
                        <td>
                          <span className={`badge ${
                            claim.status === 'APPROVED' || claim.status === 'SETTLED' ? 'badge-approved' :
                            claim.status === 'SUBMITTED' || claim.status === 'UNDER_REVIEW' ? 'badge-pending' : 'badge-rejected'
                          }`}>
                            {formatLabel(claim.status)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. POLICY VERIFICATION & CREATION VIEW */}
          {activeTab === 'Policy Verification' && (
            <div className="panel-card">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">Policies & Underwriting Registry ({policiesList.length})</h3>
                  <p style={{ fontSize: '0.85rem', color: '#64748b' }}>Create new customer policies and verify active coverage</p>
                </div>
                <button
                  onClick={() => setShowCreatePolicyModal(true)}
                  className="btn btn-primary btn-sm"
                >
                  + Create Policy
                </button>
              </div>
              <div style={{ padding: '24px' }}>
                {policiesList.length === 0 ? (
                  <div style={{ textAlign: 'center', color: '#64748b', padding: '32px' }}>
                    No policies found in policy-service. Click <strong>+ Create Policy</strong> to issue one.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {policiesList.map((policy) => (
                      <div key={policy.id} style={{ padding: '16px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                        <div>
                          <div style={{ fontWeight: '700', color: '#0b2545' }}>
                            {policy.policyNumber} — {policy.policyName}
                          </div>
                          <div style={{ fontSize: '0.85rem', color: '#64748b' }}>
                            Customer ID: {policy.customerId} | Category: {formatLabel(policy.category)} | Coverage: {formatAmount(policy.coverageAmount)} | Premium: {formatAmount(policy.premiumAmount)} ({policy.premiumFrequency || 'MONTHLY'})
                          </div>
                        </div>
                        <span className={`badge ${policy.status === 'ACTIVE' ? 'badge-approved' : 'badge-pending'}`}>
                          {formatLabel(policy.status)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5. CLAIM REVIEW WORKBENCH */}
          {activeTab === 'Claim Review' && (
            <div className="panel-card">
              <div className="panel-header">
                <h3 className="panel-title">Claim Adjudication Workbench</h3>
                <span className="badge badge-navy">Priority Queue Mode</span>
              </div>
              <div style={{ padding: '24px' }}>
                <p style={{ color: '#475569', marginBottom: '20px' }}>
                  Claims are ordered by urgency and insurance type (Medical claims prioritized first):
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                  {pendingClaims.map((c) => (
                    <div key={c.id} style={{ border: '1px solid #e2e8f0', padding: '16px', borderRadius: '8px', background: '#ffffff' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <strong style={{ color: '#0b2545' }}>{c.claimNumber || `CLM-${c.id}`}</strong>
                        <span className="badge" style={getPriorityBadgeStyle(c.priority)}>{c.priority}</span>
                      </div>
                      <div style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '4px' }}>
                        Customer #{c.customerId} • {c.policyNumber || `Policy #${c.policyId}`}
                      </div>
                      <div style={{ fontSize: '0.9rem', fontWeight: '700', color: '#2563eb', marginBottom: '12px' }}>
                        {formatAmount(c.claimedAmount)} • {formatLabel(c.category)}
                      </div>
                      <button onClick={() => openReviewModal(c)} className="btn btn-primary btn-sm" style={{ width: '100%' }}>
                        Open Review Modal →
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 6. REPORTS VIEW */}
          {activeTab === 'Reports' && (
            <div className="panel-card">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">Actuarial & Compliance Audits</h3>
                  <p style={{ fontSize: '0.85rem', color: '#64748b' }}>Regulatory submissions and loss ratio evaluations</p>
                </div>
                <span className="badge badge-navy">{pendingReports.length} Active Audits</span>
              </div>
              <div className="data-table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Report Reference</th>
                      <th>Audit Title</th>
                      <th>Department</th>
                      <th>Submission Deadline</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingReports.map(report => (
                      <tr key={report.id}>
                        <td style={{ fontWeight: '700', color: '#0b2545' }}>{report.id}</td>
                        <td style={{ fontWeight: '600' }}>{report.title}</td>
                        <td>{report.department}</td>
                        <td style={{ color: '#b45309', fontWeight: '600' }}>{report.deadline}</td>
                        <td>
                          <span className="badge" style={{
                            backgroundColor: report.priority === 'Urgent' ? '#fef2f2' : '#eff6ff',
                            color: report.priority === 'Urgent' ? '#b91c1c' : '#1d4ed8',
                            border: `1px solid ${report.priority === 'Urgent' ? '#fecaca' : '#bfdbfe'}`
                          }}>
                            {report.priority}
                          </span>
                        </td>
                        <td>
                          <span className="badge badge-pending">{report.status}</span>
                        </td>
                        <td>
                          <button
                            onClick={() => alert(`Opening audit dossier for ${report.id}...`)}
                            className="btn btn-secondary btn-sm"
                          >
                            Inspect Dossier
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 7. PROFILE VIEW */}
          {activeTab === 'Profile' && (
            <div className="panel-card" style={{ maxWidth: '800px', margin: '0 auto' }}>
              <div className="panel-header">
                <h3 className="panel-title">Underwriter Officer Credentials</h3>
                <span className="badge badge-approved">Active Duty</span>
              </div>
              <div style={{ padding: '28px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '28px' }}>
                  <div style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    backgroundColor: '#0b2545',
                    color: '#ffffff',
                    fontSize: '1.5rem',
                    fontWeight: '800',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    MV
                  </div>
                  <div>
                    <h4 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0b2545' }}>{employee.name}</h4>
                    <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
                      Employee ID: <strong>{employee.id}</strong> • {employee.role}
                    </p>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  <div className="policy-detail-row">
                    <span className="label">Employee ID</span>
                    <span className="val">{employee.id}</span>
                  </div>
                  <div className="policy-detail-row">
                    <span className="label">Official Role</span>
                    <span className="val">{employee.role}</span>
                  </div>
                  <div className="policy-detail-row">
                    <span className="label">Division / Dept</span>
                    <span className="val">{employee.department}</span>
                  </div>
                  <div className="policy-detail-row">
                    <span className="label">Regional Headquarters</span>
                    <span className="val">{employee.office}</span>
                  </div>
                  <div className="policy-detail-row">
                    <span className="label">Underwriting Authority</span>
                    <span className="val" style={{ color: '#1d4ed8' }}>{employee.clearanceLevel}</span>
                  </div>
                  <div className="policy-detail-row">
                    <span className="label">Official Email</span>
                    <span className="val">{employee.email}</span>
                  </div>
                  <div className="policy-detail-row">
                    <span className="label">Monthly Settlement Cap</span>
                    <span className="val" style={{ color: '#047857' }}>{employee.stats.monthlySettlementVolume}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* CLAIM REVIEW MODAL */}
      {selectedClaimForReview && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Adjudicate Claim: {selectedClaimForReview.claimNumber || `CLM-${selectedClaimForReview.id}`}</h3>
                <p style={{ fontSize: '0.85rem', color: '#64748b' }}>
                  Customer ID: {selectedClaimForReview.customerId} • Priority: {selectedClaimForReview.priority}
                </p>
              </div>
              <button onClick={closeReviewModal} style={{ fontSize: '1.25rem', color: '#64748b' }}>✕</button>
            </div>

            <div className="modal-body">
              {reviewSuccessMessage ? (
                <div className="badge badge-approved" style={{ display: 'block', padding: '16px', textAlign: 'center', fontSize: '1rem' }}>
                  {reviewSuccessMessage}
                </div>
              ) : (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', background: '#f8fafc', padding: '16px', borderRadius: '8px' }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: '700' }}>Policy Under Review</div>
                      <div style={{ fontWeight: '700', color: '#0b2545' }}>{selectedClaimForReview.policyNumber || `Policy #${selectedClaimForReview.policyId}`}</div>
                      <div style={{ fontSize: '0.8rem', color: '#64748b' }}>SLA Due: {selectedClaimForReview.slaDueDate || '—'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: '700' }}>Claimed Amount</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: '800', color: '#2563eb' }}>{formatAmount(selectedClaimForReview.claimedAmount)}</div>
                    </div>
                  </div>

                  <div>
                    <h5 style={{ fontSize: '0.85rem', color: '#475569', textTransform: 'uppercase', marginBottom: '6px', fontWeight: '700' }}>
                      Insurance Category & Statement
                    </h5>
                    <div style={{ padding: '12px', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '0.9rem', color: '#0f172a' }}>
                      <strong>{formatLabel(selectedClaimForReview.category)}:</strong> {selectedClaimForReview.description}
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Underwriter Determination Note (Optional)</label>
                    <textarea
                      rows="3"
                      className="input-field"
                      placeholder="Add adjudication justification, policy exclusions verified, or rejection reason..."
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                    ></textarea>
                  </div>
                </>
              )}
            </div>

            {!reviewSuccessMessage && (
              <div className="modal-footer">
                <button onClick={closeReviewModal} className="btn btn-secondary" disabled={adjudicating}>
                  Cancel
                </button>
                <button
                  onClick={() => handleDecision('Rejected')}
                  className="btn btn-danger"
                  disabled={adjudicating}
                >
                  {adjudicating ? 'Processing...' : 'Reject Claim'}
                </button>
                <button
                  onClick={() => handleDecision('Approved')}
                  className="btn btn-success"
                  disabled={adjudicating}
                >
                  {adjudicating ? 'Processing...' : '✓ Approve Claim & Issue Settlement'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CREATE POLICY MODAL */}
      {showCreatePolicyModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '640px' }}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Create New Insurance Policy</h3>
                <p style={{ fontSize: '0.85rem', color: '#64748b' }}>Issue an active policy to a customer ID</p>
              </div>
              <button onClick={() => setShowCreatePolicyModal(false)} style={{ fontSize: '1.25rem', color: '#64748b' }}>✕</button>
            </div>

            <form onSubmit={handleCreatePolicy}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {policyMessage && (
                  <div className="badge badge-approved" style={{ display: 'block', padding: '12px', textAlign: 'center' }}>
                    ✓ {policyMessage}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Policy Name</label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="e.g. Comprehensive Health Shield"
                      value={newPolicy.policyName}
                      onChange={(e) => setNewPolicy({ ...newPolicy, policyName: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Customer ID</label>
                    <input
                      type="number"
                      min="1"
                      className="input-field"
                      value={newPolicy.customerId}
                      onChange={(e) => setNewPolicy({ ...newPolicy, customerId: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Insurance Category</label>
                    <select
                      className="input-field"
                      value={newPolicy.category}
                      onChange={(e) => setNewPolicy({ ...newPolicy, category: e.target.value })}
                    >
                      <option value="HEALTH">Health / Medical</option>
                      <option value="AUTO">Auto / Motor</option>
                      <option value="PROPERTY">Property / Home</option>
                      <option value="LIFE">Life</option>
                      <option value="COMMERCIAL">Commercial</option>
                      <option value="MARINE">Marine</option>
                      <option value="TRAVEL">Travel</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Premium Frequency</label>
                    <select
                      className="input-field"
                      value={newPolicy.premiumFrequency}
                      onChange={(e) => setNewPolicy({ ...newPolicy, premiumFrequency: e.target.value })}
                    >
                      <option value="MONTHLY">Monthly</option>
                      <option value="QUARTERLY">Quarterly</option>
                      <option value="ANNUALLY">Annually</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Coverage ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      className="input-field"
                      placeholder="500000"
                      value={newPolicy.coverageAmount}
                      onChange={(e) => setNewPolicy({ ...newPolicy, coverageAmount: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Deductible ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="input-field"
                      value={newPolicy.deductibleAmount}
                      onChange={(e) => setNewPolicy({ ...newPolicy, deductibleAmount: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>Premium ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      className="input-field"
                      placeholder="420"
                      value={newPolicy.premiumAmount}
                      onChange={(e) => setNewPolicy({ ...newPolicy, premiumAmount: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Start Date</label>
                    <input
                      type="date"
                      className="input-field"
                      value={newPolicy.startDate}
                      onChange={(e) => setNewPolicy({ ...newPolicy, startDate: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Expiry Date</label>
                    <input
                      type="date"
                      className="input-field"
                      value={newPolicy.expiryDate}
                      onChange={(e) => setNewPolicy({ ...newPolicy, expiryDate: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    rows="2"
                    className="input-field"
                    placeholder="Policy coverage summary..."
                    value={newPolicy.description}
                    onChange={(e) => setNewPolicy({ ...newPolicy, description: e.target.value })}
                  ></textarea>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreatePolicyModal(false)} className="btn btn-secondary" disabled={creatingPolicy}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creatingPolicy}>
                  {creatingPolicy ? 'Creating...' : 'Create Policy'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
