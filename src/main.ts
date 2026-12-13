import "./style.css";
import { Game } from "./game/Game";

const canvas = document.getElementById("view");
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("Missing #view canvas");
}

const game = new Game(canvas);
game.start();
