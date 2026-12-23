import {

    Color,
    LinearSRGBColorSpace,
    ShaderMaterial

}from 'three'

import { EDITOR_COLORS } from '../../editor-colors'

import VertCube from './shaders/cube-edges.vert.ts'
import FragCube from './shaders/cube-edges.frag.ts'

export default class CubeEdgesMaterial extends ShaderMaterial {
  constructor() {
    
    const opts = {

        vertexShader : VertCube,
        fragmentShader : FragCube,
        uniforms: {
            thickness: {value: 1.5},
            // written straight to the screen, so no colour conversion
            faceColor: {value: new Color().setStyle(EDITOR_COLORS.cubeFace, LinearSRGBColorSpace)},
            edgeColor: {value: new Color().setStyle(EDITOR_COLORS.cubeEdge, LinearSRGBColorSpace)}
        },
        side: 2,
        extensions: {
            derivatives: true
        }

    }

    super( opts )
  }
}