import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

const NEXT_STATUS_LABEL = {
  booked: 'Check In',
  'checked-in': 'Start Consultation',
  'in-consultation': 'Complete Visit',
};

export default function DoctorPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      setLoading(true);
      try {
        const [apptRes, docRes] = await Promise.all([
          apiClient.get('/appointments', {
            headers: { Authorization: `Bearer ${token}` },
          }),
          apiClient.get('/doctors'),
        ]);
        if (!active) return;
        setAppointments(apptRes.data.appointments || []);
        setDoctors(docRes.data.doctors || []);
      } catch (err) {
        if (!active) return;
        if (err.response?.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setMessage(err.response?.data?.message || 'Unable to load doctor queue.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboard();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleAdvanceStatus = async (id) => {
    setMessage('');
    try {
      const res = await apiClient.patch(
        `/appointments/${id}/status`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updated = res.data.appointment;
      setAppointments((prev) =>
        prev.map((a) => (a._id === updated._id ? updated : a))
      );
    } catch (err) {
      setMessage(err.response?.data?.message || 'Status update failed.');
    }
  };

  const handleToggleAvailability = async (doctorId) => {
    setMessage('');
    try {
      const res = await apiClient.patch(
        `/doctors/${doctorId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updated = res.data.doctor;
      setDoctors((prev) =>
        prev.map((d) => (d._id === updated._id ? updated : d))
      );
    } catch (err) {
      setMessage(err.response?.data?.message || 'Could not update availability.');
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>Doctor Panel</h1>
          <p className="subtitle">
            Manage doctor availability and advance patient visits through consultation stages.
          </p>
        </div>
      </div>

      {message && <div className="alert alert-info">{message}</div>}

      {loading ? (
        <div className="loading-box">Loading clinic queue...</div>
      ) : (
        <div className="form-grid" style={{ gap: '1.5rem' }}>
          <div className="card">
            <h2 style={{ marginTop: 0 }}>Doctor Availability (Cache Invalidated on Toggle)</h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Doctor</th>
                    <th>Specialization</th>
                    <th>Fee</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {doctors.map((doc) => (
                    <tr key={doc._id}>
                      <td>{doc.name}</td>
                      <td>{doc.specialization}</td>
                      <td>₹{doc.consultationFee}</td>
                      <td>{doc.isAvailable ? 'Available' : 'Unavailable'}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleToggleAvailability(doc._id)}
                        >
                          Toggle Availability
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <h2 style={{ marginTop: 0 }}>Patient Visit Status Queue</h2>
            {appointments.length === 0 ? (
              <p className="subtitle">No appointments scheduled yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Appointment No</th>
                      <th>Patient</th>
                      <th>Doctor</th>
                      <th>Date & Slot</th>
                      <th>Status</th>
                      <th>Update</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((appt) => {
                      const nextLabel = NEXT_STATUS_LABEL[appt.status];
                      return (
                        <tr key={appt._id}>
                          <td>{appt.appointmentNo}</td>
                          <td>{appt.patientId?.name || 'Patient'}</td>
                          <td>{appt.doctorId?.name || 'Doctor'}</td>
                          <td>
                            {new Date(appt.date).toISOString().slice(0, 10)} · {appt.timeSlot}
                          </td>
                          <td>{appt.status}</td>
                          <td>
                            {nextLabel ? (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => handleAdvanceStatus(appt._id)}
                              >
                                {nextLabel}
                              </button>
                            ) : (
                              <span className="subtitle">No further steps</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
