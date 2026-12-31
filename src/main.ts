import { createPinia } from 'pinia'
import { createApp } from 'vue'

import App from './App.vue'
import router from './router'
// Liga o tema já na entrada: telas fora dos layouts (404) também acompanham o aparelho.
import './composables/useTheme'
import './assets/main.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')
