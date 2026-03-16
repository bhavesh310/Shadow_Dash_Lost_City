import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import GamePage from "@/pages/GamePage";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<GamePage />} />
        </Routes>
      </BrowserRouter>

      <footer className="app-footer">
        ⚡ Built by <span className="footer-name">Bhavesh</span>
      </footer>
    </div>
  );
}

export default App;