import ChatAPI from "./api/ChatAPI";

export default class Chat {
  constructor(container) {
    this.container = container;
    // this.api = new ChatAPI('http://localhost:3000');
    this.api = new ChatAPI('https://ws-backend-2l3t.onrender.com')
    this.websocket = null;
    this.currentUser = null;
    this.messages = [];
    this.users = [];
  }

  init() {
    this.renderLoginForm();
    this.registerEvents();
  }

  bindToDOM() {
    this.loginForm = this.container.querySelector('.login-form');
    this.chatContainer = this.container.querySelector('.chat-container');
    this.messageInput = this.container.querySelector('.message-input');
    this.sendButton = this.container.querySelector('.send-button');
    this.messagesContainer = this.container.querySelector('.messages-container');
    this.usersContainer = this.container.querySelector('.users-container');
    this.exitButton = this.container.querySelector('.exit-button');
  }

  registerEvents() {
    this.container.addEventListener('submit', (e) => {
      e.preventDefault();
      
      if (e.target.classList.contains('login-form')) {
        this.onEnterChatHandler(e);
      }
    });

    this.container.addEventListener('click', (e) => {
      if (e.target.classList.contains('send-button')) {
        this.sendMessage();
      } else if (e.target.classList.contains('exit-button')) {
        this.exitChat();
      }
    });

    this.container.addEventListener('keypress', (e) => {
      if (e.key === 'Enter' && e.target.classList.contains('message-input')) {
        e.preventDefault();
        this.sendMessage();
      }
    });
  }

  subscribeOnEvents() {
    if (this.websocket) {
      this.websocket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        
        if (Array.isArray(data)) {
          this.updateUsersList(data);
        } else {
          this.renderMessage(data);
        }
      };

      this.websocket.onclose = () => {
        console.log('Соединение WebSocket закрылось');
        alert('Соединение закрылось');
      };

      this.websocket.onerror = (error) => {
        console.error('WebSocket error:', error);
      };
    }
  }

  async onEnterChatHandler(e) {
    const usernameInput = e.target.querySelector('.username-input');
    const username = usernameInput.value.trim();

    if (!username) {
      alert('Введите свой псевдоним');
      return;
    }

    try {
      const result = await this.api.create({ name: username });
      
      if (result.status === 'ok') {
        this.currentUser = result.user;
        this.setupWebSocket();
        this.renderChat();
      } else {
        alert(result.message || 'Ошибка входа в чат');
      }
    } catch (error) {
      if(error.status === 409) {
        console.error('Error:', error);
        alert('Такой псевдоним уже используется в чате');

      } else {
        // console.error('Login error:', error);
        alert('Ошибка соединения');
      }
      
    }
  }

  setupWebSocket() {
    this.websocket = new WebSocket('wss://ws-backend-2l3t.onrender.com/');
    
    this.websocket.onopen = () => {
      console.log('Соединение WebSocket успешно установлено');
      this.subscribeOnEvents();
    };
  }

  sendMessage() {
    const input = this.container.querySelector('.message-input');
    const messageText = input.value.trim();

    if (!messageText || !this.currentUser || !this.websocket) return;

    const message = {
      type: 'send',
      user: this.currentUser,
      text: messageText,
      timestamp: new Date().toISOString()
    };

    this.websocket.send(JSON.stringify(message));
    input.value = '';
  }

  renderMessage(data) {
    const messagesContainer = this.container.querySelector('.messages-container');
    if (!messagesContainer) return;

    const messageElement = document.createElement('div');
    messageElement.className = 'message';
    
    const isCurrentUser = data.user && data.user.id === this.currentUser.id;
    messageElement.classList.add(isCurrentUser ? 'message-outgoing' : 'message-incoming');

    const time = new Date(data.timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });

    messageElement.innerHTML = `
      <div class="message-header">
        <span class="message-user">${data.user?.name || 'Unknown'}</span>
        <span class="message-time">${time}</span>
      </div>
      <div class="message-text">${data.text}</div>
    `;

    messagesContainer.appendChild(messageElement);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  updateUsersList(users) {
    const usersContainer = this.container.querySelector('.users-container');
    if (!usersContainer) return;

    usersContainer.innerHTML = `
      <h3>Online (${users.length})</h3>
      ${users.map(user => `
        <div class="user-item ${user.id === this.currentUser.id ? 'current-user' : ''}">
          <span class="user-name">${user.name}</span>
        </div>
      `).join('')}
    `;
  }

  exitChat() {
    if (this.websocket && this.currentUser) {
      const exitMessage = {
        type: 'exit',
        user: this.currentUser
      };
      this.websocket.send(JSON.stringify(exitMessage));
    }
    
    this.websocket?.close();
    this.renderLoginForm();
  }

  renderLoginForm() {
    this.container.innerHTML = `
      <div class="login-container">
        <form class="login-form">
          <h2>Введите свой псевдоним</h2>
          <input 
            type="text" 
            class="username-input" 
            placeholder="Уникальное имя" 
            required
            maxlength="50"
          >
          <button type="submit" class="login-button">Продолжить</button>
        </form>
      </div>
    `;
    this.bindToDOM();
  }

  renderChat() {
    this.container.innerHTML = `
      <div class="chat-container">
        <div class="chat-header">
          <h2>Chat Room</h2>
          <div class="user-info">
            You: <strong>${this.currentUser.name}</strong>
          </div>
          <button class="exit-button">Exit</button>
        </div>
        
        <div class="chat-main">
          <div class="users-sidebar">
            <div class="users-container">
              <h3>Online (0)</h3>
              <!-- Users will be loaded here -->
            </div>
          </div>
          
          <div class="chat-content">
            <div class="messages-container">
              <!-- Messages will appear here -->
            </div>
            
            <div class="message-input-container">
              <input 
                type="text" 
                class="message-input" 
                placeholder="Введите сообщение..."
                maxlength="500"
              >
              <button class="send-button">Send</button>
            </div>
          </div>
        </div>
      </div>
    `;
    this.bindToDOM();
  }
}