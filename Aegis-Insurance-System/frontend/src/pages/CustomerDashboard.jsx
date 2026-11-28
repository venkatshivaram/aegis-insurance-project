
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function CustomerDashboard({ currentUser, onLogout }) {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('Dashboard');
  const [policies, setPolicies] = useState([]);
  const [claimsList, setClaimsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');
  const [submissionSuccess, setSubmissionSuccess] = useState(false);

  const [newClaim, setNewClaim] = useState({
    policyId: '',
    amount: '',
    category: 'MEDICAL',
    priority: 'NORMAL',
    details: '',
    incidentDate: ''
  });

  const PRIORITY_POLICY = {
    URGENT: {
      slaDays: 1,
      stage: 'Urgent Triage Queue',
      bg: '#fef2f2',
      color: '#b91c1c',
      border: '#fecaca'
    },
    HIGH: {
      slaDays: 3,
      stage: 'Expedited Review',
      bg: '#fffbeb',
      color: '#b45309',
      border: '#fde68a'
    },
    NORMAL: {
      slaDays: 7,
      stage: 'Initial Review',
      bg: '#eff6ff',
      color: '#1d4ed8',
      border: '#bfdbfe'
    },
    LOW: {
      slaDays: 14,
      stage: 'Standard Queue',
      bg: '#f8fafc',
      color: '#475569',
      border: '#cbd5e1'
    }
  };

  const formatAmount = (amount) => {
    if (amount == null) return '—';

    return '$' + Number(amount).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  const formatStatus = (status) => {
    if (!status) return 'Unknown';

    return String(status)
      .toLowerCase()
      .replace(/_/g, ' ')
      .replace(/\b\w/g, letter => letter.toUpperCase());
  };

  const formatDate = (date) => {
    if (!date) return '—';
    return String(date).split('T')[0];
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'APPROVED':
      case 'SETTLED':
        return 'badge-approved';
      case 'REJECTED':
      case 'CANCELLED':
        return 'badge-pending';
      default:
        return 'badge-pending';
    }
  };

  const handleLogout = () => {
    if (onLogout) onLogout();
    navigate('/');
  };

  // LOAD REAL CUSTOMER POLICIES AND CLAIMS
  const loadCustomerData = async () => {
    if (!currentUser?.id || !currentUser?.token) {
      setApiError('Please log in again to access your dashboard.');
      setLoading(false);
      return;
    }

    const headers = {
      Authorization: `Bearer ${currentUser.token}`,
      'Content-Type': 'application/json'
    };

    try {
      setLoading(true);
      setApiError('');

      const [policyResponse, claimResponse] = await Promise.all([
        fetch(`/api/policies/customer/${currentUser.id}`, { headers }),
        fetch(`/api/claims/customer/${currentUser.id}`, { headers })
      ]);

      if (!policyResponse.ok) {
        throw new Error('Unable to load your policies.');
      }

      if (!claimResponse.ok) {
        throw new Error('Unable to load your claims.');
      }

      const policyData = await policyResponse.json();
      const claimData = await claimResponse.json();

      setPolicies(policyData);
      setClaimsList(claimData);

      setNewClaim(previous => ({
        ...previous,
        policyId: previous.policyId || (
          policyData.length ? String(policyData[0].id) : ''
        )
      }));
    } catch (error) {
      setApiError(error.message || 'Unable to connect to the server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomerData();
  }, [currentUser?.id, currentUser?.token]);

  // SUBMIT CLAIM TO BACKEND
  const handleSubmitClaim = async (e) => {
    e.preventDefault();

    if (!newClaim.policyId || !newClaim.amount || !newClaim.details.trim()) {
      alert('Please fill in all required claim details.');
      return;
    }

    if (Number(newClaim.amount) <= 0) {
      alert('Claim amount must be greater than zero.');
      return;
    }

    const selectedPolicy = policies.find(
      policy => String(policy.id) === String(newClaim.policyId)
    );

    if (!selectedPolicy) {
      alert('Please select a valid policy.');
      return;
    }

    try {
      setSubmitting(true);

      const requestBody = {
        customerId: currentUser.id,
        policyId: selectedPolicy.id,
        policyNumber: selectedPolicy.policyNumber,
        category: newClaim.category,
        priority: newClaim.priority,
        claimedAmount: Number(newClaim.amount),
        description: newClaim.details.trim(),
        incidentDate: newClaim.incidentDate || null
      };

      const response = await fetch('/api/claims', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${currentUser.token}`
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || 'Claim submission failed.');
      }

      const createdClaim = await response.json();

      setClaimsList(previous => [createdClaim, ...previous]);

      setSubmissionSuccess(true);

      setNewClaim({
        policyId: String(selectedPolicy.id),
        amount: '',
        category: 'MEDICAL',
        priority: 'NORMAL',
        details: '',
        incidentDate: ''
      });

      setActiveTab('My Claims');

    } catch (error) {
      alert(error.message || 'Unable to submit claim.');
    } finally {
      setSubmitting(false);
    }
  };

  const totalClaimsCount = claimsList.length;

  const pendingClaimsCount = claimsList.filter(claim =>
    ['SUBMITTED', 'UNDER_REVIEW'].includes(claim.status)
  ).length;

  const approvedClaimsCount = claimsList.filter(claim =>
    ['APPROVED', 'SETTLED'].includes(claim.status)
  ).length;

  const activePolicies = policies.filter(
    policy => policy.status === 'ACTIVE'
  );

  const customerName = currentUser?.name || currentUser?.username || 'Customer';

  const initials = customerName
    .split(' ')
    .map(part => part[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const selectedTrackingClaim = claimsList[0];

  const policyForClaim = (claim) => {
    return policies.find(policy => policy.id === claim.policyId);
  };

  const getPolicyName = (claim) => {
    const policy = policyForClaim(claim);
    return policy?.policyName || claim.policyNumber || `Policy #${claim.policyId}`;
  };

  const getClaimDate = (claim) => {
    return formatDate(claim.submissionDate || claim.createdAt);
  };

  return (
    <div className="dashboard-layout">
      {/* SIDEBAR */}
      <aside className="dashboard-sidebar">
        <div className="sidebar-header">
          <svg width="28" height="28" viewBox="0 0 24 24"
            fill="none" stroke="#60a5fa" strokeWidth="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <div>
            <div className="brand-title">AEGIS ASSURANCE</div>
            <div className="portal-badge">Customer Portal</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {[
            ['Dashboard', '📊'],
            ['My Policies', '📄'],
            ['Submit Claim', '➕'],
            ['My Claims', '📑'],
            ['Claim Status', '⏱️'],
            ['Profile', '👤']
          ].map(([tab, icon]) => (
            <button
              key={tab}
              className={`sidebar-nav-item ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              <span>{icon}</span> {tab}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            id="customer-logout-btn"
            className="sidebar-nav-item logout"
            onClick={handleLogout}
          >
            <span>🚪</span> Logout
          </button>
        </div>
      </aside>

      {/* MAIN VIEW */}
      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="topbar-left">
            <h2>{activeTab}</h2>
          </div>

          <div className="topbar-right">
            <div className="user-profile-badge">
              <div className="avatar">{initials}</div>
              <div className="user-meta">
                <div className="user-name">{customerName}</div>
                <div className="user-role">
                  Customer ID: {currentUser?.id}
                </div>
              </div>
            </div>

            <button onClick={handleLogout} className="btn btn-secondary btn-sm">
              Logout
            </button>
          </div>
        </header>

        <div className="dashboard-content">

          {loading && (
            <div className="panel-card" style={{ padding: '30px', textAlign: 'center' }}>
              Loading your customer information...
            </div>
          )}

          {!loading && apiError && (
            <div className="panel-card" style={{ padding: '24px', color: '#b91c1c' }}>
              <p>{apiError}</p>
              <button
                className="btn btn-primary"
                onClick={loadCustomerData}
                style={{ marginTop: '12px' }}
              >
                Retry
              </button>
            </div>
          )}

          {!loading && !apiError && (
            <>
              {/* DASHBOARD */}
              {activeTab === 'Dashboard' && (
                <div>
                  <div style={{
                    background: 'linear-gradient(135deg, #0b2545 0%, #134074 100%)',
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
                        Welcome back, {customerName}
                      </h3>
                      <p style={{ color: '#cbd5e1', fontSize: '0.9rem' }}>
                        Customer ID: <strong style={{ color: '#93c5fd' }}>
                          {currentUser?.id}
                        </strong>
                        {' '}| Customer Portal
                      </p>
                    </div>

                    <button
                      onClick={() => setActiveTab('Submit Claim')}
                      className="btn btn-primary"
                      style={{ backgroundColor: '#2563eb', borderColor: '#2563eb' }}
                    >
                      + File New Claim
                    </button>
                  </div>

                  <div className="metrics-row">
                    <div className="metric-card">
                      <div className="metric-header">
                        <span className="metric-title">Active Policies</span>
                        <span className="metric-icon" style={{ background: '#eff6ff', color: '#1d4ed8' }}>📄</span>
                      </div>
                      <div className="metric-val">{activePolicies.length}</div>
                      <div className="metric-sub">Currently active policies</div>
                    </div>

                    <div className="metric-card">
                      <div className="metric-header">
                        <span className="metric-title">Total Claims</span>
                        <span className="metric-icon" style={{ background: '#f1f5f9', color: '#475569' }}>📑</span>
                      </div>
                      <div className="metric-val">{totalClaimsCount}</div>
                      <div className="metric-sub">Lifetime claim submissions</div>
                    </div>

                    <div className="metric-card">
                      <div className="metric-header">
                        <span className="metric-title">Pending Claims</span>
                        <span className="metric-icon" style={{ background: '#fffbeb', color: '#b45309' }}>⏳</span>
                      </div>
                      <div className="metric-val" style={{ color: '#b45309' }}>
                        {pendingClaimsCount}
                      </div>
                      <div className="metric-sub">Currently under review</div>
                    </div>

                    <div className="metric-card">
                      <div className="metric-header">
                        <span className="metric-title">Approved Claims</span>
                        <span className="metric-icon" style={{ background: '#ecfdf5', color: '#047857' }}>✅</span>
                      </div>
                      <div className="metric-val" style={{ color: '#047857' }}>
                        {approvedClaimsCount}
                      </div>
                      <div className="metric-sub">Approved or settled claims</div>
                    </div>
                  </div>

                  <div className="panel-card">
                    <div className="panel-header">
                      <h3 className="panel-title">Recent Claims</h3>
                      <button
                        onClick={() => setActiveTab('My Claims')}
                        className="btn btn-secondary btn-sm"
                      >
                        View All Claims →
                      </button>
                    </div>

                    <div className="data-table-wrapper">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Claim ID</th>
                            <th>Policy</th>
                            <th>Amount</th>
                            <th>Date Filed</th>
                            <th>Category</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {claimsList.slice(0, 3).map(claim => (
                            <tr key={claim.id}>
                              <td style={{ fontWeight: '700', color: '#0b2545' }}>
                                {claim.claimNumber || claim.id}
                              </td>
                              <td>{getPolicyName(claim)}</td>
                              <td style={{ fontWeight: '600' }}>
                                {formatAmount(claim.claimedAmount)}
                              </td>
                              <td style={{ color: '#64748b' }}>
                                {getClaimDate(claim)}
                              </td>
                              <td>{formatStatus(claim.category)}</td>
                              <td>
                                <span className={`badge ${getStatusClass(claim.status)}`}>
                                  {formatStatus(claim.status)}
                                </span>
                              </td>
                            </tr>
                          ))}
                          {claimsList.length === 0 && (
                            <tr>
                              <td colSpan="6" style={{ textAlign: 'center', padding: '24px' }}>
                                No claims submitted yet.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="panel-card">
                    <div className="panel-header">
                      <h3 className="panel-title">Active Coverage Plans</h3>
                      <button
                        onClick={() => setActiveTab('My Policies')}
                        className="btn btn-secondary btn-sm"
                      >
                        Manage Policies →
                      </button>
                    </div>

                    <div style={{ padding: '24px' }}>
                      <div className="policies-grid">
                        {activePolicies.map(policy => (
                          <div key={policy.id} className="policy-card-item">
                            <div className="policy-num">
                              {policy.policyNumber} • {formatStatus(policy.category)}
                            </div>
                            <h4>{policy.policyName}</h4>

                            <div className="policy-detail-row">
                              <span className="label">Total Coverage</span>
                              <span className="val">{formatAmount(policy.coverageAmount)}</span>
                            </div>
                            <div className="policy-detail-row">
                              <span className="label">Deductible</span>
                              <span className="val">{formatAmount(policy.deductibleAmount)}</span>
                            </div>
                            <div className="policy-detail-row">
                              <span className="label">Premium</span>
                              <span className="val">{formatAmount(policy.premiumAmount)}</span>
                            </div>
                            <div className="policy-detail-row">
                              <span className="label">Status</span>
                              <span className="badge badge-active">
                                {formatStatus(policy.status)}
                              </span>
                            </div>
                          </div>
                        ))}
                        {activePolicies.length === 0 && (
                          <p>No active policies found.</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* MY POLICIES */}
              {activeTab === 'My Policies' && (
                <div className="panel-card">
                  <div className="panel-header">
                    <h3 className="panel-title">
                      My Insurance Policies ({policies.length})
                    </h3>
                    <span className="badge badge-navy">All Policies</span>
                  </div>

                  <div style={{ padding: '24px' }}>
                    <div className="policies-grid">
                      {policies.map(policy => (
                        <div key={policy.id} className="policy-card-item">
                          <div className="policy-num">{policy.policyNumber}</div>
                          <h4>{policy.policyName}</h4>

                          <p style={{ color: '#64748b', fontSize: '0.85rem', marginBottom: '16px' }}>
                            Category: <strong>{formatStatus(policy.category)}</strong>
                            {' '}| Network: <strong>{policy.networkName || '—'}</strong>
                          </p>

                          <div className="policy-detail-row">
                            <span className="label">Coverage Limit</span>
                            <span className="val">{formatAmount(policy.coverageAmount)}</span>
                          </div>
                          <div className="policy-detail-row">
                            <span className="label">Deductible</span>
                            <span className="val">{formatAmount(policy.deductibleAmount)}</span>
                          </div>
                          <div className="policy-detail-row">
                            <span className="label">Premium Cost</span>
                            <span className="val">{formatAmount(policy.premiumAmount)}</span>
                          </div>
                          <div className="policy-detail-row">
                            <span className="label">Start Date</span>
                            <span className="val">{formatDate(policy.startDate)}</span>
                          </div>
                          <div className="policy-detail-row">
                            <span className="label">Expiry Date</span>
                            <span className="val">{formatDate(policy.expiryDate)}</span>
                          </div>
                          <div className="policy-detail-row">
                            <span className="label">Status</span>
                            <span className="badge badge-approved">
                              {formatStatus(policy.status)}
                            </span>
                          </div>
                        </div>
                      ))}

                      {policies.length === 0 && (
                        <p>No policies found for your account.</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* SUBMIT CLAIM */}
              {activeTab === 'Submit Claim' && (
                <div className="panel-card" style={{ maxWidth: '750px', margin: '0 auto' }}>
                  <div className="panel-header">
                    <h3 className="panel-title">File an Insurance Claim</h3>
                    <span className="badge badge-navy">Direct Submission</span>
                  </div>

                  <div style={{ padding: '28px' }}>
                    {submissionSuccess && (
                      <div className="badge badge-approved" style={{
                        display: 'block',
                        padding: '14px',
                        marginBottom: '20px',
                        textAlign: 'center',
                        fontSize: '0.9rem'
                      }}>
                        ✓ Claim submitted successfully!
                      </div>
                    )}

                    {policies.length === 0 ? (
                      <p>You need an insurance policy before submitting a claim.</p>
                    ) : (
                      <form onSubmit={handleSubmitClaim} style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '20px'
                      }}>
                        <div className="form-group">
                          <label>Select Covered Policy</label>
                          <select
                            className="input-field"
                            value={newClaim.policyId}
                            onChange={e => setNewClaim({
                              ...newClaim,
                              policyId: e.target.value
                            })}
                            required
                          >
                            <option value="">Select a policy</option>
                            {policies.map(policy => (
                              <option key={policy.id} value={policy.id}>
                                {policy.policyName} ({policy.policyNumber})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr',
                          gap: '16px'
                        }}>
                          <div className="form-group">
                            <label>Claim Amount ($ USD)</label>
                            <input
                              type="number"
                              min="0.01"
                              step="0.01"
                              className="input-field"
                              placeholder="e.g. 1450.00"
                              value={newClaim.amount}
                              onChange={e => setNewClaim({
                                ...newClaim,
                                amount: e.target.value
                              })}
                              required
                            />
                          </div>

                          <div className="form-group">
                            <label>Incident Category</label>
                            <select
                              className="input-field"
                              value={newClaim.category}
                              onChange={e => setNewClaim({
                                ...newClaim,
                                category: e.target.value
                              })}
                            >
                              <option value="MEDICAL">Medical</option>
                              <option value="DENTAL">Dental</option>
                              <option value="VISION">Vision</option>
                              <option value="OUTPATIENT">Outpatient</option>
                              <option value="EMERGENCY">Emergency</option>
                              <option value="SURGERY">Surgery</option>
                              <option value="COLLISION">Vehicle Collision</option>
                              <option value="THEFT">Theft</option>
                              <option value="ROAD_DAMAGE">Road Damage</option>
                              <option value="WATER_DAMAGE">Water Damage</option>
                              <option value="FIRE_DAMAGE">Fire Damage</option>
                              <option value="TRAVEL">Travel</option>
                              <option value="PERSONAL_ACCIDENT">Personal Accident</option>
                              <option value="LIABILITY">Liability</option>
                              <option value="OTHER">Other</option>
                            </select>
                          </div>
                        </div>

                        <div className="form-group">
                          <label>Incident Date</label>
                          <input
                            type="date"
                            className="input-field"
                            value={newClaim.incidentDate}
                            onChange={e => setNewClaim({
                              ...newClaim,
                              incidentDate: e.target.value
                            })}
                          />
                        </div>

                        <div className="form-group">
                          <label>Urgency / Priority Level</label>
                          <select
                            className="input-field"
                            value={newClaim.priority}
                            onChange={e => setNewClaim({
                              ...newClaim,
                              priority: e.target.value
                            })}
                          >
                            <option value="URGENT">Urgent — Critical / Emergency</option>
                            <option value="HIGH">High — Time-Sensitive</option>
                            <option value="NORMAL">Normal — Standard Processing</option>
                            <option value="LOW">Low — Non-Urgent / Routine</option>
                          </select>
                        </div>

                        <div className="form-group">
                          <label>Incident Description & Justification</label>
                          <textarea
                            rows="4"
                            className="input-field"
                            placeholder="Provide details of the incident..."
                            value={newClaim.details}
                            onChange={e => setNewClaim({
                              ...newClaim,
                              details: e.target.value
                            })}
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label>Supporting Documents</label>
                          <div style={{
                            border: '2px dashed #cbd5e1',
                            borderRadius: '8px',
                            padding: '24px',
                            textAlign: 'center',
                            backgroundColor: '#f8fafc'
                          }}>
                            <div style={{ fontSize: '1.75rem', marginBottom: '8px' }}>📎</div>
                            <div style={{ fontSize: '0.875rem', color: '#475569', fontWeight: '600' }}>
                              Document upload is not yet connected.
                            </div>
                          </div>
                        </div>

                        <div style={{
                          display: 'flex',
                          justifyContent: 'flex-end',
                          gap: '12px',
                          marginTop: '12px'
                        }}>
                          <button
                            type="button"
                            onClick={() => setActiveTab('Dashboard')}
                            className="btn btn-secondary"
                          >
                            Cancel
                          </button>

                          <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={submitting}
                          >
                            {submitting ? 'Submitting...' : 'Submit Claim →'}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              )}

              {/* MY CLAIMS */}
              {activeTab === 'My Claims' && (
                <div className="panel-card">
                  <div className="panel-header">
                    <h3 className="panel-title">
                      All Submitted Claims ({claimsList.length})
                    </h3>
                    <button
                      onClick={() => setActiveTab('Submit Claim')}
                      className="btn btn-primary btn-sm"
                    >
                      + New Claim
                    </button>
                  </div>

                  <div className="data-table-wrapper">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Claim Reference</th>
                          <th>Policy</th>
                          <th>Claimed Amount</th>
                          <th>Date Filed</th>
                          <th>Category</th>
                          <th>Priority</th>
                          <th>Workflow Stage</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {claimsList.map(claim => {
                          const priority = PRIORITY_POLICY[claim.priority] || PRIORITY_POLICY.NORMAL;

                          return (
                            <tr key={claim.id}>
                              <td style={{ fontWeight: '700', color: '#0b2545' }}>
                                {claim.claimNumber || claim.id}
                              </td>
                              <td>{getPolicyName(claim)}</td>
                              <td style={{ fontWeight: '600' }}>
                                {formatAmount(claim.claimedAmount)}
                              </td>
                              <td style={{ color: '#64748b' }}>
                                {getClaimDate(claim)}
                              </td>
                              <td>{formatStatus(claim.category)}</td>
                              <td>
                                <span className="badge" style={{
                                  backgroundColor: priority.bg,
                                  color: priority.color,
                                  border: `1px solid ${priority.border}`
                                }}>
                                  {formatStatus(claim.priority)}
                                </span>
                              </td>
                              <td style={{ fontSize: '0.85rem', color: '#475569' }}>
                                {claim.stage || 'Processing'}
                              </td>
                              <td>
                                <span className={`badge ${getStatusClass(claim.status)}`}>
                                  {formatStatus(claim.status)}
                                </span>
                              </td>
                            </tr>
                          );
                        })}

                        {claimsList.length === 0 && (
                          <tr>
                            <td colSpan="8" style={{ textAlign: 'center', padding: '24px' }}>
                              No claims submitted yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* CLAIM STATUS */}
              {activeTab === 'Claim Status' && (
                <div className="panel-card">
                  <div className="panel-header">
                    <h3 className="panel-title">Claim Status Tracking</h3>
                    {selectedTrackingClaim && (
                      <span className={`badge ${getStatusClass(selectedTrackingClaim.status)}`}>
                        {formatStatus(selectedTrackingClaim.status)}
                      </span>
                    )}
                  </div>

                  <div style={{ padding: '32px' }}>
                    {!selectedTrackingClaim ? (
                      <p>No claims are available to track yet.</p>
                    ) : (
                      <>
                        <div style={{
                          marginBottom: '24px',
                          background: '#f8fafc',
                          padding: '20px',
                          borderRadius: '10px',
                          border: '1px solid #e2e8f0'
                        }}>
                          <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                            gap: '16px'
                          }}>
                            <div>
                              <div className="metric-title">Claim ID</div>
                              <strong>{selectedTrackingClaim.claimNumber || selectedTrackingClaim.id}</strong>
                            </div>
                            <div>
                              <div className="metric-title">Policy</div>
                              <strong>{getPolicyName(selectedTrackingClaim)}</strong>
                            </div>
                            <div>
                              <div className="metric-title">Claim Amount</div>
                              <strong style={{ color: '#2563eb' }}>
                                {formatAmount(selectedTrackingClaim.claimedAmount)}
                              </strong>
                            </div>
                            <div>
                              <div className="metric-title">Date Filed</div>
                              <strong>{getClaimDate(selectedTrackingClaim)}</strong>
                            </div>
                          </div>
                        </div>

                        <h4 style={{ marginBottom: '20px' }}>Claim Progress</h4>

                        <div style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '20px'
                        }}>
                          {[
                            {
                              title: 'Claim Submitted',
                              done: true,
                              description: `Submitted on ${getClaimDate(selectedTrackingClaim)}`
                            },
                            {
                              title: 'Under Review',
                              done: ['UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SETTLED'].includes(selectedTrackingClaim.status),
                              description: 'Claim review and verification'
                            },
                            {
                              title: 'Adjudication',
                              done: ['APPROVED', 'REJECTED', 'SETTLED'].includes(selectedTrackingClaim.status),
                              description: 'Final coverage decision'
                            },
                            {
                              title: 'Settlement',
                              done: selectedTrackingClaim.status === 'SETTLED',
                              description: 'Settlement and disbursement'
                            }
                          ].map((step, index) => (
                            <div key={step.title} style={{
                              display: 'flex',
                              gap: '16px',
                              alignItems: 'flex-start'
                            }}>
                              <div style={{
                                width: '32px',
                                height: '32px',
                                minWidth: '32px',
                                borderRadius: '50%',
                                background: step.done ? '#047857' : '#cbd5e1',
                                color: '#ffffff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 'bold'
                              }}>
                                {step.done ? '✓' : index + 1}
                              </div>
                              <div>
                                <div style={{
                                  fontWeight: '700',
                                  color: step.done ? '#047857' : '#475569'
                                }}>
                                  {step.title}
                                </div>
                                <div style={{ fontSize: '0.85rem', color: '#64748b' }}>
                                  {step.description}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {selectedTrackingClaim.rejectionReason && (
                          <div style={{
                            marginTop: '24px',
                            padding: '16px',
                            background: '#fef2f2',
                            color: '#b91c1c',
                            borderRadius: '8px'
                          }}>
                            Rejection reason: {selectedTrackingClaim.rejectionReason}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* PROFILE */}
              {activeTab === 'Profile' && (
                <div className="panel-card" style={{ maxWidth: '800px', margin: '0 auto' }}>
                  <div className="panel-header">
                    <h3 className="panel-title">Policyholder Profile Information</h3>
                    <span className="badge badge-approved">Account Profile</span>
                  </div>

                  <div style={{ padding: '28px' }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '20px',
                      marginBottom: '28px'
                    }}>
                      <div style={{
                        width: '64px',
                        height: '64px',
                        borderRadius: '50%',
                        backgroundColor: '#eff6ff',
                        color: '#0b2545',
                        fontSize: '1.5rem',
                        fontWeight: '800',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '2px solid #bfdbfe'
                      }}>
                        {initials}
                      </div>
                      <div>
                        <h4 style={{
                          fontSize: '1.25rem',
                          fontWeight: '800',
                          color: '#0b2545'
                        }}>
                          {customerName}
                        </h4>
                        <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
                          Customer ID: <strong>{currentUser?.id}</strong>
                        </p>
                      </div>
                    </div>

                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '20px'
                    }}>
                      <div className="policy-detail-row">
                        <span className="label">Full Legal Name</span>
                        <span className="val">{customerName}</span>
                      </div>
                      <div className="policy-detail-row">
                        <span className="label">Login ID</span>
                        <span className="val">{currentUser?.username || '—'}</span>
                      </div>
                      <div className="policy-detail-row">
                        <span className="label">Registered Email</span>
                        <span className="val">{currentUser?.email || '—'}</span>
                      </div>
                      <div className="policy-detail-row">
                        <span className="label">Primary Phone</span>
                        <span className="val">{currentUser?.phone || '—'}</span>
                      </div>
                      <div className="policy-detail-row">
                        <span className="label">Account Role</span>
                        <span className="val">{formatStatus(currentUser?.role)}</span>
                      </div>
                      <div className="policy-detail-row">
                        <span className="label">Total Policies</span>
                        <span className="val">{policies.length}</span>
                      </div>
                      <div className="policy-detail-row">
                        <span className="label">Total Claims</span>
                        <span className="val">{claimsList.length}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
