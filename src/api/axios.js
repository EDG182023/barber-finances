import axios from "axios";

const API = axios.create({
  baseURL: "https://barber-finances-4.onrender.com", // Cambia esta URL según tu entorno
});

export default API;
