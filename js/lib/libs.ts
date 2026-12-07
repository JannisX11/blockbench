import * as GIFEnc from 'gifenc'
import $ from 'jquery'
import * as threejs from "three"
import JSZip from 'jszip'
import Prism from 'prismjs'
import 'prismjs/components/prism-json'
import GIF from './gif'
import { vSortable } from './sortable_vue'
import {marked} from 'marked'
import { APNGencoder } from './canvas2apng'
import DOMPurify from 'dompurify'
import * as Vue from 'vue'

const THREE = Object.assign({}, threejs);

export {
    GIFEnc,
    GIF,
    THREE,
    $,
    $ as jQuery,
    Vue,
    JSZip,
    vSortable,
    Prism,
    marked,
    APNGencoder,
    DOMPurify,
}
const global = {
    GIFEnc,
    THREE,
    jQuery: $,
    $,
    Vue,
    JSZip,
    vSortable,
    Prism,
    marked,
    APNGencoder,
    DOMPurify,
}
Object.assign(window, global);
