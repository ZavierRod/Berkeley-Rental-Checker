export type HealthStatus = "ok";

export interface ApiHealth {
  service: "api";
  status: HealthStatus;
}

export interface DatabaseHealth {
  connected: true;
  service: "database";
  status: HealthStatus;
}
