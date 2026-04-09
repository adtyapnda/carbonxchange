import React, { useState } from 'react';
import { uploadDocument } from '../api/client';

const INITIAL_FORM = {
  project_name: '',
  registry_id: '',
  developer: '',
  project_type: '',
  claimed_credits: '',
  latitude: '',
  longitude: '',
  country: '',
  methodology: '',
  document_text: '',
};

const PROJECT_TYPES = [
  'REDD+',
  'Afforestation',
  'Reforestation',
  'Avoided Deforestation',
  'Solar',
  'Wind',
  'Renewable Energy',
  'Cookstove',
  'Clean Water',
  'Mangrove',
  'Blue Carbon',
  'Peatland',
  'Biogas',
  'Methane Capture',
  'Other',
];

export default function ProjectForm({ onSubmit, loading, prefill }) {
  const [form, setForm] = useState(() => prefill ? { ...INITIAL_FORM, ...prefill } : INITIAL_FORM);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    setUploadStatus('Extracting text...');

    try {
      const result = await uploadDocument(file);
      setForm((prev) => ({ ...prev, document_text: result.full_text }));
      setUploadStatus(`Extracted ${result.text_length.toLocaleString()} characters from ${result.filename}`);
    } catch (err) {
      setUploadStatus(`Upload failed: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = { ...form };

    if (payload.claimed_credits) payload.claimed_credits = parseFloat(payload.claimed_credits);
    else payload.claimed_credits = null;
    if (payload.latitude) payload.latitude = parseFloat(payload.latitude);
    else payload.latitude = null;
    if (payload.longitude) payload.longitude = parseFloat(payload.longitude);
    else payload.longitude = null;

    Object.keys(payload).forEach((key) => {
      if (payload[key] === '') payload[key] = null;
    });

    onSubmit(payload);
  };

  const inputStyle = {
    width: '100%',
    padding: '10px 14px',
    borderRadius: '8px',
    border: '1px solid #d1d5db',
    fontSize: '14px',
    fontFamily: 'Inter, sans-serif',
    backgroundColor: '#fff',
    transition: 'border-color 0.2s, box-shadow 0.2s',
    outline: 'none',
    boxSizing: 'border-box',
  };

  const labelStyle = {
    display: 'block',
    fontSize: '13px',
    fontWeight: 600,
    color: '#374151',
    marginBottom: '6px',
  };

  const fieldGroup = {
    marginBottom: '16px',
  };

  const hintStyle = {
    fontSize: '11px',
    color: '#9ca3af',
    marginTop: '4px',
    fontStyle: 'italic',
  };

  return (
    <form onSubmit={handleSubmit}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
        <div style={{ ...fieldGroup, gridColumn: '1 / -1' }}>
          <label style={labelStyle}>Project Name *</label>
          <input
            style={inputStyle}
            name="project_name"
            value={form.project_name}
            onChange={handleChange}
            placeholder="e.g., Kariba REDD+ Project"
            required
          />
          <div style={hintStyle}>Used by L1 Registry Search + L3 News Scan</div>
        </div>

        <div style={fieldGroup}>
          <label style={labelStyle}>Registry ID</label>
          <input
            style={inputStyle}
            name="registry_id"
            value={form.registry_id}
            onChange={handleChange}
            placeholder="e.g., VCS-902"
          />
          <div style={hintStyle}>L1 — Exact lookup on Verra, Gold Standard, ACR</div>
        </div>

        <div style={fieldGroup}>
          <label style={labelStyle}>Developer / Organization</label>
          <input
            style={inputStyle}
            name="developer"
            value={form.developer}
            onChange={handleChange}
            placeholder="e.g., South Pole Group"
          />
          <div style={hintStyle}>L3 — Searched for fraud, lawsuits, controversies</div>
        </div>

        <div style={fieldGroup}>
          <label style={labelStyle}>Project Type</label>
          <select
            style={inputStyle}
            name="project_type"
            value={form.project_type}
            onChange={handleChange}
          >
            <option value="">Select type...</option>
            {PROJECT_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <div style={hintStyle}>L4 Geospatial + L5 NDVI — Expected land use & vegetation</div>
        </div>

        <div style={fieldGroup}>
          <label style={labelStyle}>Claimed Credits (tCO2e)</label>
          <input
            style={inputStyle}
            type="number"
            name="claimed_credits"
            value={form.claimed_credits}
            onChange={handleChange}
            placeholder="e.g., 500000"
          />
          <div style={hintStyle}>L1 double-counting check + L2 document math validation</div>
        </div>

        <div style={fieldGroup}>
          <label style={labelStyle}>Latitude</label>
          <input
            style={inputStyle}
            type="number"
            step="any"
            name="latitude"
            value={form.latitude}
            onChange={handleChange}
            placeholder="e.g., -16.0"
          />
          <div style={hintStyle}>L4 Geospatial + L5 Sentinel-2 satellite query</div>
        </div>

        <div style={fieldGroup}>
          <label style={labelStyle}>Longitude</label>
          <input
            style={inputStyle}
            type="number"
            step="any"
            name="longitude"
            value={form.longitude}
            onChange={handleChange}
            placeholder="e.g., 28.0"
          />
          <div style={hintStyle}>L4 Geospatial + L5 Sentinel-2 satellite query</div>
        </div>

        <div style={fieldGroup}>
          <label style={labelStyle}>Country</label>
          <input
            style={inputStyle}
            name="country"
            value={form.country}
            onChange={handleChange}
            placeholder="e.g., Zimbabwe"
          />
          <div style={hintStyle}>L4 — Cross-referenced with reverse geocoding</div>
        </div>

        <div style={fieldGroup}>
          <label style={labelStyle}>Methodology</label>
          <input
            style={inputStyle}
            name="methodology"
            value={form.methodology}
            onChange={handleChange}
            placeholder="e.g., VM0009"
          />
          <div style={hintStyle}>L2 — Checked against document text for adherence</div>
        </div>
      </div>

      <div style={{ ...fieldGroup, marginTop: '8px' }}>
        <label style={labelStyle}>Upload Project Document (PDF, DOCX, TXT)</label>
        <div style={{
          border: '2px dashed #d1d5db',
          borderRadius: '8px',
          padding: '20px',
          textAlign: 'center',
          backgroundColor: '#f9fafb',
        }}>
          <input
            type="file"
            accept=".pdf,.docx,.txt"
            onChange={handleFileUpload}
            disabled={uploading}
            style={{ fontSize: '14px' }}
          />
          {uploadStatus && (
            <p style={{
              marginTop: '8px',
              fontSize: '13px',
              color: uploadStatus.includes('failed') ? '#dc2626' : '#059669',
            }}>
              {uploadStatus}
            </p>
          )}
        </div>
      </div>

      <div style={fieldGroup}>
        <label style={labelStyle}>Or Paste Document Text</label>
        <textarea
          style={{ ...inputStyle, minHeight: '100px', resize: 'vertical' }}
          name="document_text"
          value={form.document_text}
          onChange={handleChange}
          placeholder="Paste project documentation text here for document intelligence analysis..."
        />
      </div>

      <button
        type="submit"
        disabled={loading || !form.project_name}
        style={{
          width: '100%',
          padding: '14px',
          borderRadius: '10px',
          border: 'none',
          backgroundColor: loading ? '#9ca3af' : '#059669',
          color: '#fff',
          fontSize: '16px',
          fontWeight: 700,
          fontFamily: 'Inter, sans-serif',
          cursor: loading ? 'not-allowed' : 'pointer',
          transition: 'background-color 0.2s',
          marginTop: '8px',
        }}
      >
        {loading ? 'Analyzing...' : 'Verify Carbon Credits'}
      </button>
    </form>
  );
}
