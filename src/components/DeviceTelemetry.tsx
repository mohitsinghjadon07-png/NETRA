
import React from 'react';
import './device-telemetry.css';

interface DeviceTelemetryProps {
  cpu: number | null | undefined;
  memory: number | null | undefined;
  disk: number | null | undefined;
  uptimeSeconds: number | null | undefined;
}

function formatPercentage(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }

  return `${value.toFixed(1)}%`;
}

function formatUptime(seconds: number | null | undefined): string {
  if (
    seconds === null ||
    seconds === undefined ||
    !Number.isFinite(seconds) ||
    seconds < 0
  ) {
    return '—';
  }

  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;

  return `${minutes}m`;
}

function Metric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="device-telemetry__metric">
      <span className="device-telemetry__label">{label}</span>
      <strong className="device-telemetry__value">{value}</strong>
    </div>
  );
}

export default function DeviceTelemetry({
  cpu,
  memory,
  disk,
  uptimeSeconds,
}: DeviceTelemetryProps) {
  return (
    <section className="device-telemetry">
      <div className="device-telemetry__header">
        <div>
          <h3>Endpoint Telemetry</h3>
          <p>Latest metrics reported by the NETRA agent</p>
        </div>

        <span className="device-telemetry__indicator">
          DEVICE METRICS
        </span>
      </div>

      <div className="device-telemetry__grid">
        <Metric label="CPU Usage" value={formatPercentage(cpu)} />
        <Metric label="RAM Usage" value={formatPercentage(memory)} />
        <Metric label="Disk Usage" value={formatPercentage(disk)} />
        <Metric
          label="System Uptime"
          value={formatUptime(uptimeSeconds)}
        />
      </div>
    </section>
  );
}
