"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.YjsDocumentService = void 0;
const Y = __importStar(require("yjs"));
class YjsDocumentService {
    docs = new Map();
    getOrCreateDoc(roomId) {
        const existing = this.docs.get(roomId);
        if (existing) {
            return existing;
        }
        const doc = new Y.Doc();
        this.docs.set(roomId, doc);
        return doc;
    }
    getDoc(roomId) {
        return this.docs.get(roomId);
    }
    applyUpdate(roomId, update, origin = 'remote') {
        const doc = this.getOrCreateDoc(roomId);
        Y.applyUpdate(doc, update, origin);
    }
    encodeStateAsUpdate(roomId, encodedStateVector) {
        const doc = this.getOrCreateDoc(roomId);
        if (encodedStateVector && encodedStateVector.byteLength > 0) {
            return Y.encodeStateAsUpdate(doc, encodedStateVector);
        }
        return Y.encodeStateAsUpdate(doc);
    }
    encodeStateVector(roomId) {
        const doc = this.getOrCreateDoc(roomId);
        return Y.encodeStateVector(doc);
    }
    destroyDoc(roomId) {
        const doc = this.docs.get(roomId);
        if (!doc)
            return;
        doc.destroy();
        this.docs.delete(roomId);
    }
}
exports.YjsDocumentService = YjsDocumentService;
