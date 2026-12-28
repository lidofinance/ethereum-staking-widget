import metrics from '../metrics/index.js';

// observes one upstream call in the external response time histogram
export const measureExternalCall = async <T>(
  url: string,
  request: () => Promise<T>,
): Promise<T> => {
  const endTimer = metrics.request.apiTimingsExternal.startTimer({
    hostname: new URL(url).hostname,
  });
  let status = '5xx';
  try {
    const result = await request();
    status = '2xx';
    return result;
  } finally {
    endTimer({ status });
  }
};
