export const SCAN_EVENTS = {
  started: "scan.started",
  fileDiscovered: "scan.file.discovered",
  findingCreated: "scan.finding.created",
  completed: "scan.completed",
  failed: "scan.failed",
} as const;

export type ScanStartedEvent = {
  name: typeof SCAN_EVENTS.started;
  data: {
    jobId: string;
  };
};

export type ScanFileDiscoveredEvent = {
  name: typeof SCAN_EVENTS.fileDiscovered;
  data: {
    jobId: string;
    fileId: string;
    path: string;
  };
};

export type ScanFindingCreatedEvent = {
  name: typeof SCAN_EVENTS.findingCreated;
  data: {
    jobId: string;
    findingId: string;
    idempotencyKey: string;
  };
};

export type ScanCompletedEvent = {
  name: typeof SCAN_EVENTS.completed;
  data: {
    jobId: string;
  };
};

export type ScanFailedEvent = {
  name: typeof SCAN_EVENTS.failed;
  data: {
    jobId: string;
    errorMessage: string;
  };
};

export type ScanEvent =
  | ScanStartedEvent
  | ScanFileDiscoveredEvent
  | ScanFindingCreatedEvent
  | ScanCompletedEvent
  | ScanFailedEvent;
