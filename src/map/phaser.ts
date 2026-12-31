// Só as peças do Phaser 3.90 que o mapa usa: câmera, imagem, desenho vetorial, texturas e os dois renderizadores.
// O pacote inteiro traz física, som, carregador e partículas; aqui eles não são baixados nem lidos pelo aparelho.
import type P from 'phaser';
import Game from 'phaser/src/core/Game';
import * as Scale from 'phaser/src/scale/const';
import 'phaser/src/events/EventEmitter';
import 'phaser/src/cameras/2d/CameraManager';
import 'phaser/src/gameobjects/DisplayList';
import 'phaser/src/gameobjects/GameObjectFactory';
import 'phaser/src/gameobjects/UpdateList';
import 'phaser/src/gameobjects/graphics/GraphicsFactory';
import 'phaser/src/gameobjects/image/ImageFactory';
import 'phaser/src/scene/ScenePlugin';
export type { P as Phaser };
export const Engine = Game as unknown as typeof P.Game;
export const AUTO = 0, NONE = (Scale as unknown as { default?: { NONE?: number } }).default?.NONE ?? 0;
