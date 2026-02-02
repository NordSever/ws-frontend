import createRequest from './createRequest';

export default class ChatAPI {
  constructor(baseUrl = '') {
    this.baseUrl = baseUrl;
  }

  create(data, callback) {
    return createRequest({
      url: `${this.baseUrl}/new-user`,
      method: 'POST',
      body: data,
      callback
    });
  }
}