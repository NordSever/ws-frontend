const createRequest = async (options = {}) => {
  const {
    url,
    method = 'GET',
    body,
    headers = {},
    callback
  } = options;

  try {
    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      },
      body: body ? JSON.stringify(body) : undefined
    });

    if (!response.ok) {
      const error = new Error(`HTTP error! Status: ${response.status}`);
      error.status = response.status;
      throw error;
    }

    const data = await response.json();
    
    if (callback) {
      callback(null, data);
    }
    
    return data;
  } catch (error) {
    console.error('Request failed:', error);
    if (callback) {
      callback(error, null);
    }
    throw error;
  }
};

export default createRequest;