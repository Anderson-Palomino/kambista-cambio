import { createPinia } from 'pinia';
import { createApp } from 'vue';
import { createWebHistory } from 'vue-router';
import App from './app/App.vue';
import { conectarSesion } from './app/conectar-sesion';
import { crearRouter } from './app/router';
import './app/estilos.css';

const app = createApp(App);
// Pinia va primero: los guards del router consultan la sesión.
app.use(createPinia());
const router = crearRouter(createWebHistory());
conectarSesion(router);
app.use(router).mount('#app');
