import { createChatApp } from './app.js';
import { config } from '../../sparka-webapp/src/server/config/index.js';

createChatApp().listen(config.port, () => {
  console.log(`Sparka chat API listening on :${config.port} (store=${config.storeDriver}, chat=${config.chat.enabled ? 'on' : 'off'})`);
});
