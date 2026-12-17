export function getItfdCollections(isSharedTesting) {
  if (isSharedTesting) {
    return {
      applications: 'itfd_demo_applications',
      activity: 'itfd_demo_activity',
      registryKeys: 'itfd_demo_registryKeys',
      counterCollection: 'counters',
      counterDocId: 'itfd_demo_applications',
      counterPath: 'counters/itfd_demo_applications',
      storageRoot: 'itfd_demo_documents',
      mode: 'demo',
    };
  }

  return {
    applications: 'itfd_applications',
    activity: 'itfd_activity',
    registryKeys: 'itfd_registryKeys',
    counterCollection: 'counters',
    counterDocId: 'itfd_applications',
    counterPath: 'counters/itfd_applications',
    storageRoot: 'itfd_documents',
    mode: 'production',
  };
}
