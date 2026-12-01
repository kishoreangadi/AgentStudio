"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// node_modules/ws/lib/constants.js
var require_constants = __commonJS({
  "node_modules/ws/lib/constants.js"(exports2, module2) {
    "use strict";
    var BINARY_TYPES = ["nodebuffer", "arraybuffer", "fragments"];
    var hasBlob = typeof Blob !== "undefined";
    if (hasBlob) BINARY_TYPES.push("blob");
    module2.exports = {
      BINARY_TYPES,
      CLOSE_TIMEOUT: 3e4,
      EMPTY_BUFFER: Buffer.alloc(0),
      GUID: "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
      hasBlob,
      kForOnEventAttribute: Symbol("kIsForOnEventAttribute"),
      kListener: Symbol("kListener"),
      kStatusCode: Symbol("status-code"),
      kWebSocket: Symbol("websocket"),
      NOOP: () => {
      }
    };
  }
});

// node_modules/ws/lib/buffer-util.js
var require_buffer_util = __commonJS({
  "node_modules/ws/lib/buffer-util.js"(exports2, module2) {
    "use strict";
    var { websocketMask, websocketUnmask } = require("http");
    var {
      types: { isAnyArrayBuffer }
    } = require("util");
    var { EMPTY_BUFFER } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    function concat(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) return list[0];
      const target = Buffer.allocUnsafe(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function _mask(source, mask, output, offset, length) {
      for (let i = 0; i < length; i++) {
        output[offset + i] = source[i] ^ mask[i & 3];
      }
    }
    function _unmask(buffer, mask) {
      for (let i = 0; i < buffer.length; i++) {
        buffer[i] ^= mask[i & 3];
      }
    }
    function toArrayBuffer(buf) {
      if (buf.length === buf.buffer.byteLength) {
        return buf.buffer;
      }
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
    }
    function toBuffer(data) {
      toBuffer.readOnly = true;
      if (Buffer.isBuffer(data)) return data;
      let buf;
      if (isAnyArrayBuffer(data)) {
        buf = new FastBuffer(data);
      } else if (ArrayBuffer.isView(data)) {
        buf = new FastBuffer(data.buffer, data.byteOffset, data.byteLength);
      } else {
        buf = Buffer.from(data);
        toBuffer.readOnly = false;
      }
      return buf;
    }
    module2.exports = {
      concat,
      mask: _mask,
      toArrayBuffer,
      toBuffer,
      unmask: _unmask
    };
    if (websocketMask) {
      module2.exports.mask = function(source, mask, output, offset, length) {
        if (length < 24) _mask(source, mask, output, offset, length);
        else websocketMask(source, mask, output, offset, length);
      };
      module2.exports.unmask = function(buffer, mask) {
        if (buffer.length < 24) _unmask(buffer, mask);
        else websocketUnmask(buffer, mask);
      };
    } else if (!process.env.WS_NO_BUFFER_UTIL) {
      try {
        const bufferUtil = require("bufferutil");
        module2.exports.mask = function(source, mask, output, offset, length) {
          if (length < 48) _mask(source, mask, output, offset, length);
          else bufferUtil.mask(source, mask, output, offset, length);
        };
        module2.exports.unmask = function(buffer, mask) {
          if (buffer.length < 32) _unmask(buffer, mask);
          else bufferUtil.unmask(buffer, mask);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/limiter.js
var require_limiter = __commonJS({
  "node_modules/ws/lib/limiter.js"(exports2, module2) {
    "use strict";
    var kDone = Symbol("kDone");
    var kRun = Symbol("kRun");
    var Limiter = class {
      /**
       * Creates a new `Limiter`.
       *
       * @param {Number} [concurrency=Infinity] The maximum number of jobs allowed
       *     to run concurrently
       */
      constructor(concurrency) {
        this[kDone] = () => {
          this.pending--;
          this[kRun]();
        };
        this.concurrency = concurrency || Infinity;
        this.jobs = [];
        this.pending = 0;
      }
      /**
       * Adds a job to the queue.
       *
       * @param {Function} job The job to run
       * @public
       */
      add(job) {
        this.jobs.push(job);
        this[kRun]();
      }
      /**
       * Removes a job from the queue and runs it if possible.
       *
       * @private
       */
      [kRun]() {
        if (this.pending === this.concurrency) return;
        if (this.jobs.length) {
          const job = this.jobs.shift();
          this.pending++;
          job(this[kDone]);
        }
      }
    };
    module2.exports = Limiter;
  }
});

// node_modules/ws/lib/permessage-deflate.js
var require_permessage_deflate = __commonJS({
  "node_modules/ws/lib/permessage-deflate.js"(exports2, module2) {
    "use strict";
    var zlib = require("zlib");
    var bufferUtil = require_buffer_util();
    var Limiter = require_limiter();
    var { kStatusCode } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    var TRAILER = Buffer.from([0, 0, 255, 255]);
    var kPerMessageDeflate = Symbol("permessage-deflate");
    var kTotalLength = Symbol("total-length");
    var kCallback = Symbol("callback");
    var kBuffers = Symbol("buffers");
    var kError = Symbol("error");
    var windowBitsRegex = /^(?:[89]|1[0-5])$/;
    var zlibLimiter;
    var PerMessageDeflate2 = class {
      /**
       * Creates a PerMessageDeflate instance.
       *
       * @param {Object} [options] Configuration options
       * @param {(Boolean|Number)} [options.clientMaxWindowBits] Advertise support
       *     for, or request, a custom client window size
       * @param {Boolean} [options.clientNoContextTakeover=false] Advertise/
       *     acknowledge disabling of client context takeover
       * @param {Number} [options.concurrencyLimit=10] The number of concurrent
       *     calls to zlib
       * @param {Boolean} [options.isServer=false] Create the instance in either
       *     server or client mode
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {(Boolean|Number)} [options.serverMaxWindowBits] Request/confirm the
       *     use of a custom server window size
       * @param {Boolean} [options.serverNoContextTakeover=false] Request/accept
       *     disabling of server context takeover
       * @param {Number} [options.threshold=1024] Size (in bytes) below which
       *     messages should not be compressed if context takeover is disabled
       * @param {Object} [options.zlibDeflateOptions] Options to pass to zlib on
       *     deflate
       * @param {Object} [options.zlibInflateOptions] Options to pass to zlib on
       *     inflate
       */
      constructor(options) {
        this._options = options || {};
        this._threshold = this._options.threshold !== void 0 ? this._options.threshold : 1024;
        this._maxPayload = this._options.maxPayload | 0;
        this._isServer = !!this._options.isServer;
        this._deflate = null;
        this._inflate = null;
        this.params = null;
        if (!zlibLimiter) {
          const concurrency = this._options.concurrencyLimit !== void 0 ? this._options.concurrencyLimit : 10;
          zlibLimiter = new Limiter(concurrency);
        }
      }
      /**
       * @type {String}
       */
      static get extensionName() {
        return "permessage-deflate";
      }
      /**
       * Create an extension negotiation offer.
       *
       * @return {Object} Extension parameters
       * @public
       */
      offer() {
        const params = {};
        if (this._options.serverNoContextTakeover) {
          params.server_no_context_takeover = true;
        }
        if (this._options.clientNoContextTakeover) {
          params.client_no_context_takeover = true;
        }
        if (this._options.serverMaxWindowBits) {
          params.server_max_window_bits = this._options.serverMaxWindowBits;
        }
        if (this._options.clientMaxWindowBits) {
          params.client_max_window_bits = this._options.clientMaxWindowBits;
        } else if (this._options.clientMaxWindowBits == null) {
          params.client_max_window_bits = true;
        }
        return params;
      }
      /**
       * Accept an extension negotiation offer/response.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Object} Accepted configuration
       * @public
       */
      accept(configurations) {
        configurations = this.normalizeParams(configurations);
        this.params = this._isServer ? this.acceptAsServer(configurations) : this.acceptAsClient(configurations);
        return this.params;
      }
      /**
       * Releases all resources used by the extension.
       *
       * @public
       */
      cleanup() {
        if (this._inflate) {
          this._inflate.close();
          this._inflate = null;
        }
        if (this._deflate) {
          const callback = this._deflate[kCallback];
          this._deflate.close();
          this._deflate = null;
          if (callback) {
            callback(
              new Error(
                "The deflate stream was closed while data was being processed"
              )
            );
          }
        }
      }
      /**
       *  Accept an extension negotiation offer.
       *
       * @param {Array} offers The extension negotiation offers
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsServer(offers) {
        const opts = this._options;
        const accepted = offers.find((params) => {
          if (opts.serverNoContextTakeover === false && params.server_no_context_takeover || params.server_max_window_bits && (opts.serverMaxWindowBits === false || typeof opts.serverMaxWindowBits === "number" && opts.serverMaxWindowBits > params.server_max_window_bits) || typeof opts.clientMaxWindowBits === "number" && (typeof params.client_max_window_bits === "number" ? opts.clientMaxWindowBits > params.client_max_window_bits : !params.client_max_window_bits)) {
            return false;
          }
          return true;
        });
        if (!accepted) {
          throw new Error("None of the extension offers can be accepted");
        }
        if (opts.serverNoContextTakeover) {
          accepted.server_no_context_takeover = true;
        }
        if (opts.clientNoContextTakeover) {
          accepted.client_no_context_takeover = true;
        }
        if (typeof opts.serverMaxWindowBits === "number") {
          accepted.server_max_window_bits = opts.serverMaxWindowBits;
        }
        if (typeof opts.clientMaxWindowBits === "number") {
          accepted.client_max_window_bits = opts.clientMaxWindowBits;
        } else if (accepted.client_max_window_bits === true || opts.clientMaxWindowBits === false) {
          delete accepted.client_max_window_bits;
        }
        return accepted;
      }
      /**
       * Accept the extension negotiation response.
       *
       * @param {Array} response The extension negotiation response
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsClient(response) {
        const params = response[0];
        if (this._options.clientNoContextTakeover === false && params.client_no_context_takeover) {
          throw new Error('Unexpected parameter "client_no_context_takeover"');
        }
        if (!params.client_max_window_bits) {
          if (typeof this._options.clientMaxWindowBits === "number") {
            params.client_max_window_bits = this._options.clientMaxWindowBits;
          }
        } else if (this._options.clientMaxWindowBits === false || typeof this._options.clientMaxWindowBits === "number" && params.client_max_window_bits > this._options.clientMaxWindowBits) {
          throw new Error(
            'Unexpected or invalid parameter "client_max_window_bits"'
          );
        }
        return params;
      }
      /**
       * Normalize parameters.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Array} The offers/response with normalized parameters
       * @private
       */
      normalizeParams(configurations) {
        configurations.forEach((params) => {
          Object.keys(params).forEach((key) => {
            let value = params[key];
            if (value.length > 1) {
              throw new Error(`Parameter "${key}" must have only a single value`);
            }
            value = value[0];
            if (key === "client_max_window_bits") {
              if (value !== true) {
                if (!windowBitsRegex.test(value)) {
                  throw new TypeError(
                    `Invalid value for parameter "${key}": ${value}`
                  );
                }
                value = +value;
              } else if (!this._isServer) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else if (key === "server_max_window_bits") {
              if (!windowBitsRegex.test(value)) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
              value = +value;
            } else if (key === "client_no_context_takeover" || key === "server_no_context_takeover") {
              if (value !== true) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else {
              throw new Error(`Unknown parameter "${key}"`);
            }
            params[key] = value;
          });
        });
        return configurations;
      }
      /**
       * Decompress data. Concurrency limited.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      decompress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._decompress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Compress data. Concurrency limited.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      compress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._compress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Decompress data.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _decompress(data, fin, callback) {
        const endpoint = this._isServer ? "client" : "server";
        if (!this._inflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._inflate = zlib.createInflateRaw({
            ...this._options.zlibInflateOptions,
            windowBits
          });
          this._inflate[kPerMessageDeflate] = this;
          this._inflate[kTotalLength] = 0;
          this._inflate[kBuffers] = [];
          this._inflate.on("error", inflateOnError);
          this._inflate.on("data", inflateOnData);
        }
        this._inflate[kCallback] = callback;
        this._inflate.write(data);
        if (fin) this._inflate.write(TRAILER);
        this._inflate.flush(() => {
          const err = this._inflate[kError];
          if (err) {
            this._inflate.close();
            this._inflate = null;
            callback(err);
            return;
          }
          const data2 = bufferUtil.concat(
            this._inflate[kBuffers],
            this._inflate[kTotalLength]
          );
          if (this._inflate._readableState.endEmitted) {
            this._inflate.close();
            this._inflate = null;
          } else {
            this._inflate[kTotalLength] = 0;
            this._inflate[kBuffers] = [];
            if (fin && this.params[`${endpoint}_no_context_takeover`]) {
              this._inflate.reset();
            }
          }
          callback(null, data2);
        });
      }
      /**
       * Compress data.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _compress(data, fin, callback) {
        const endpoint = this._isServer ? "server" : "client";
        if (!this._deflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._deflate = zlib.createDeflateRaw({
            ...this._options.zlibDeflateOptions,
            windowBits
          });
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          this._deflate.on("data", deflateOnData);
        }
        this._deflate[kCallback] = callback;
        this._deflate.write(data);
        this._deflate.flush(zlib.Z_SYNC_FLUSH, () => {
          if (!this._deflate) {
            return;
          }
          let data2 = bufferUtil.concat(
            this._deflate[kBuffers],
            this._deflate[kTotalLength]
          );
          if (fin) {
            data2 = new FastBuffer(data2.buffer, data2.byteOffset, data2.length - 4);
          }
          this._deflate[kCallback] = null;
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          if (fin && this.params[`${endpoint}_no_context_takeover`]) {
            this._deflate.reset();
          }
          callback(null, data2);
        });
      }
    };
    module2.exports = PerMessageDeflate2;
    function deflateOnData(chunk) {
      this[kBuffers].push(chunk);
      this[kTotalLength] += chunk.length;
    }
    function inflateOnData(chunk) {
      this[kTotalLength] += chunk.length;
      if (this[kPerMessageDeflate]._maxPayload < 1 || this[kTotalLength] <= this[kPerMessageDeflate]._maxPayload) {
        this[kBuffers].push(chunk);
        return;
      }
      this[kError] = new RangeError("Max payload size exceeded");
      this[kError].code = "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH";
      this[kError][kStatusCode] = 1009;
      this.removeListener("data", inflateOnData);
      this.reset();
    }
    function inflateOnError(err) {
      this[kPerMessageDeflate]._inflate = null;
      if (this[kError]) {
        this[kCallback](this[kError]);
        return;
      }
      err[kStatusCode] = 1007;
      this[kCallback](err);
    }
  }
});

// node_modules/ws/lib/validation.js
var require_validation = __commonJS({
  "node_modules/ws/lib/validation.js"(exports2, module2) {
    "use strict";
    var { isUtf8 } = require("buffer");
    var { hasBlob } = require_constants();
    var tokenChars = [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 0 - 15
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 16 - 31
      0,
      1,
      0,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      1,
      1,
      0,
      1,
      1,
      0,
      // 32 - 47
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      // 48 - 63
      0,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 64 - 79
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      1,
      1,
      // 80 - 95
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 96 - 111
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      1,
      0,
      1,
      0
      // 112 - 127
    ];
    function isValidStatusCode(code) {
      return code >= 1e3 && code <= 1014 && code !== 1004 && code !== 1005 && code !== 1006 || code >= 3e3 && code <= 4999;
    }
    function _isValidUTF8(buf) {
      const len = buf.length;
      let i = 0;
      while (i < len) {
        if ((buf[i] & 128) === 0) {
          i++;
        } else if ((buf[i] & 224) === 192) {
          if (i + 1 === len || (buf[i + 1] & 192) !== 128 || (buf[i] & 254) === 192) {
            return false;
          }
          i += 2;
        } else if ((buf[i] & 240) === 224) {
          if (i + 2 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || buf[i] === 224 && (buf[i + 1] & 224) === 128 || // Overlong
          buf[i] === 237 && (buf[i + 1] & 224) === 160) {
            return false;
          }
          i += 3;
        } else if ((buf[i] & 248) === 240) {
          if (i + 3 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || (buf[i + 3] & 192) !== 128 || buf[i] === 240 && (buf[i + 1] & 240) === 128 || // Overlong
          buf[i] === 244 && buf[i + 1] > 143 || buf[i] > 244) {
            return false;
          }
          i += 4;
        } else {
          return false;
        }
      }
      return true;
    }
    function isBlob(value) {
      return hasBlob && typeof value === "object" && typeof value.arrayBuffer === "function" && typeof value.type === "string" && typeof value.stream === "function" && (value[Symbol.toStringTag] === "Blob" || value[Symbol.toStringTag] === "File");
    }
    module2.exports = {
      isBlob,
      isValidStatusCode,
      isValidUTF8: _isValidUTF8,
      tokenChars
    };
    if (isUtf8) {
      module2.exports.isValidUTF8 = function(buf) {
        return buf.length < 24 ? _isValidUTF8(buf) : isUtf8(buf);
      };
    } else if (!process.env.WS_NO_UTF_8_VALIDATE) {
      try {
        const isValidUTF8 = require("utf-8-validate");
        module2.exports.isValidUTF8 = function(buf) {
          return buf.length < 32 ? _isValidUTF8(buf) : isValidUTF8(buf);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/receiver.js
var require_receiver = __commonJS({
  "node_modules/ws/lib/receiver.js"(exports2, module2) {
    "use strict";
    var { Writable } = require("stream");
    var PerMessageDeflate2 = require_permessage_deflate();
    var {
      BINARY_TYPES,
      EMPTY_BUFFER,
      kStatusCode,
      kWebSocket
    } = require_constants();
    var { concat, toArrayBuffer, unmask } = require_buffer_util();
    var { isValidStatusCode, isValidUTF8 } = require_validation();
    var FastBuffer = Buffer[Symbol.species];
    var GET_INFO = 0;
    var GET_PAYLOAD_LENGTH_16 = 1;
    var GET_PAYLOAD_LENGTH_64 = 2;
    var GET_MASK = 3;
    var GET_DATA = 4;
    var INFLATING = 5;
    var DEFER_EVENT = 6;
    var Receiver2 = class extends Writable {
      /**
       * Creates a Receiver instance.
       *
       * @param {Object} [options] Options object
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {String} [options.binaryType=nodebuffer] The type for binary data
       * @param {Object} [options.extensions] An object containing the negotiated
       *     extensions
       * @param {Boolean} [options.isServer=false] Specifies whether to operate in
       *     client or server mode
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       */
      constructor(options = {}) {
        super();
        this._allowSynchronousEvents = options.allowSynchronousEvents !== void 0 ? options.allowSynchronousEvents : true;
        this._binaryType = options.binaryType || BINARY_TYPES[0];
        this._extensions = options.extensions || {};
        this._isServer = !!options.isServer;
        this._maxBufferedChunks = options.maxBufferedChunks | 0;
        this._maxFragments = options.maxFragments | 0;
        this._maxPayload = options.maxPayload | 0;
        this._skipUTF8Validation = !!options.skipUTF8Validation;
        this[kWebSocket] = void 0;
        this._bufferedBytes = 0;
        this._buffers = [];
        this._compressed = false;
        this._payloadLength = 0;
        this._mask = void 0;
        this._fragmented = 0;
        this._masked = false;
        this._fin = false;
        this._opcode = 0;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._numFragments = 0;
        this._fragments = [];
        this._errored = false;
        this._loop = false;
        this._state = GET_INFO;
      }
      /**
       * Implements `Writable.prototype._write()`.
       *
       * @param {Buffer} chunk The chunk of data to write
       * @param {String} encoding The character encoding of `chunk`
       * @param {Function} cb Callback
       * @private
       */
      _write(chunk, encoding, cb) {
        if (this._opcode === 8 && this._state == GET_INFO) return cb();
        if (this._maxBufferedChunks > 0 && this._buffers.length >= this._maxBufferedChunks) {
          cb(
            this.createError(
              RangeError,
              "Too many buffered chunks",
              false,
              1008,
              "WS_ERR_TOO_MANY_BUFFERED_PARTS"
            )
          );
          return;
        }
        this._bufferedBytes += chunk.length;
        this._buffers.push(chunk);
        this.startLoop(cb);
      }
      /**
       * Consumes `n` bytes from the buffered data.
       *
       * @param {Number} n The number of bytes to consume
       * @return {Buffer} The consumed bytes
       * @private
       */
      consume(n) {
        this._bufferedBytes -= n;
        if (n === this._buffers[0].length) return this._buffers.shift();
        if (n < this._buffers[0].length) {
          const buf = this._buffers[0];
          this._buffers[0] = new FastBuffer(
            buf.buffer,
            buf.byteOffset + n,
            buf.length - n
          );
          return new FastBuffer(buf.buffer, buf.byteOffset, n);
        }
        const dst = Buffer.allocUnsafe(n);
        do {
          const buf = this._buffers[0];
          const offset = dst.length - n;
          if (n >= buf.length) {
            dst.set(this._buffers.shift(), offset);
          } else {
            dst.set(new Uint8Array(buf.buffer, buf.byteOffset, n), offset);
            this._buffers[0] = new FastBuffer(
              buf.buffer,
              buf.byteOffset + n,
              buf.length - n
            );
          }
          n -= buf.length;
        } while (n > 0);
        return dst;
      }
      /**
       * Starts the parsing loop.
       *
       * @param {Function} cb Callback
       * @private
       */
      startLoop(cb) {
        this._loop = true;
        do {
          switch (this._state) {
            case GET_INFO:
              this.getInfo(cb);
              break;
            case GET_PAYLOAD_LENGTH_16:
              this.getPayloadLength16(cb);
              break;
            case GET_PAYLOAD_LENGTH_64:
              this.getPayloadLength64(cb);
              break;
            case GET_MASK:
              this.getMask();
              break;
            case GET_DATA:
              this.getData(cb);
              break;
            case INFLATING:
            case DEFER_EVENT:
              this._loop = false;
              return;
          }
        } while (this._loop);
        if (!this._errored) cb();
      }
      /**
       * Reads the first two bytes of a frame.
       *
       * @param {Function} cb Callback
       * @private
       */
      getInfo(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        let buf = this._buffers[0];
        if (buf.length > 2) {
          this._bufferedBytes -= 2;
          this._buffers[0] = new FastBuffer(
            buf.buffer,
            buf.byteOffset + 2,
            buf.length - 2
          );
        } else {
          buf = this.consume(2);
        }
        if ((buf[0] & 48) !== 0) {
          const error = this.createError(
            RangeError,
            "RSV2 and RSV3 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_2_3"
          );
          cb(error);
          return;
        }
        const compressed = (buf[0] & 64) === 64;
        if (compressed && !this._extensions[PerMessageDeflate2.extensionName]) {
          const error = this.createError(
            RangeError,
            "RSV1 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_1"
          );
          cb(error);
          return;
        }
        this._fin = (buf[0] & 128) === 128;
        this._opcode = buf[0] & 15;
        this._payloadLength = buf[1] & 127;
        if (this._opcode === 0) {
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (!this._fragmented) {
            const error = this.createError(
              RangeError,
              "invalid opcode 0",
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._opcode = this._fragmented;
        } else if (this._opcode === 1 || this._opcode === 2) {
          if (this._fragmented) {
            const error = this.createError(
              RangeError,
              `invalid opcode ${this._opcode}`,
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._compressed = compressed;
        } else if (this._opcode > 7 && this._opcode < 11) {
          if (!this._fin) {
            const error = this.createError(
              RangeError,
              "FIN must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_FIN"
            );
            cb(error);
            return;
          }
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (this._payloadLength > 125 || this._opcode === 8 && this._payloadLength === 1) {
            const error = this.createError(
              RangeError,
              `invalid payload length ${this._payloadLength}`,
              true,
              1002,
              "WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH"
            );
            cb(error);
            return;
          }
        } else {
          const error = this.createError(
            RangeError,
            `invalid opcode ${this._opcode}`,
            true,
            1002,
            "WS_ERR_INVALID_OPCODE"
          );
          cb(error);
          return;
        }
        if (!this._fin && !this._fragmented) this._fragmented = this._opcode;
        this._masked = (buf[1] & 128) === 128;
        if (this._isServer) {
          if (!this._masked) {
            const error = this.createError(
              RangeError,
              "MASK must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_MASK"
            );
            cb(error);
            return;
          }
        } else if (this._masked) {
          const error = this.createError(
            RangeError,
            "MASK must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_MASK"
          );
          cb(error);
          return;
        }
        if (this._payloadLength === 126) this._state = GET_PAYLOAD_LENGTH_16;
        else if (this._payloadLength === 127) this._state = GET_PAYLOAD_LENGTH_64;
        else this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+16).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength16(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        this._payloadLength = this.consume(2).readUInt16BE(0);
        this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+64).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength64(cb) {
        if (this._bufferedBytes < 8) {
          this._loop = false;
          return;
        }
        const buf = this.consume(8);
        const num = buf.readUInt32BE(0);
        if (num > Math.pow(2, 53 - 32) - 1) {
          const error = this.createError(
            RangeError,
            "Unsupported WebSocket frame: payload length > 2^53 - 1",
            false,
            1009,
            "WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH"
          );
          cb(error);
          return;
        }
        this._payloadLength = num * Math.pow(2, 32) + buf.readUInt32BE(4);
        this.haveLength(cb);
      }
      /**
       * Payload length has been read.
       *
       * @param {Function} cb Callback
       * @private
       */
      haveLength(cb) {
        if (this._payloadLength && this._opcode < 8) {
          this._totalPayloadLength += this._payloadLength;
          if (this._totalPayloadLength > this._maxPayload && this._maxPayload > 0) {
            const error = this.createError(
              RangeError,
              "Max payload size exceeded",
              false,
              1009,
              "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
            );
            cb(error);
            return;
          }
        }
        if (this._masked) this._state = GET_MASK;
        else this._state = GET_DATA;
      }
      /**
       * Reads mask bytes.
       *
       * @private
       */
      getMask() {
        if (this._bufferedBytes < 4) {
          this._loop = false;
          return;
        }
        this._mask = this.consume(4);
        this._state = GET_DATA;
      }
      /**
       * Reads data bytes.
       *
       * @param {Function} cb Callback
       * @private
       */
      getData(cb) {
        let data = EMPTY_BUFFER;
        if (this._payloadLength) {
          if (this._bufferedBytes < this._payloadLength) {
            this._loop = false;
            return;
          }
          data = this.consume(this._payloadLength);
          if (this._masked && (this._mask[0] | this._mask[1] | this._mask[2] | this._mask[3]) !== 0) {
            unmask(data, this._mask);
          }
        }
        this._mask = void 0;
        if (this._opcode > 7) {
          this.controlMessage(data, cb);
          return;
        }
        if (this._maxFragments > 0 && ++this._numFragments > this._maxFragments) {
          const error = this.createError(
            RangeError,
            "Too many message fragments",
            false,
            1008,
            "WS_ERR_TOO_MANY_BUFFERED_PARTS"
          );
          cb(error);
          return;
        }
        if (this._compressed) {
          this._state = INFLATING;
          this.decompress(data, cb);
          return;
        }
        if (data.length) {
          this._messageLength = this._totalPayloadLength;
          this._fragments.push(data);
        }
        this.dataMessage(cb);
      }
      /**
       * Decompresses data.
       *
       * @param {Buffer} data Compressed data
       * @param {Function} cb Callback
       * @private
       */
      decompress(data, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        perMessageDeflate.decompress(data, this._fin, (err, buf) => {
          if (err) return cb(err);
          if (buf.length) {
            this._messageLength += buf.length;
            if (this._messageLength > this._maxPayload && this._maxPayload > 0) {
              const error = this.createError(
                RangeError,
                "Max payload size exceeded",
                false,
                1009,
                "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
              );
              cb(error);
              return;
            }
            this._fragments.push(buf);
          }
          this.dataMessage(cb);
          if (this._state === GET_INFO) this.startLoop(cb);
        });
      }
      /**
       * Handles a data message.
       *
       * @param {Function} cb Callback
       * @private
       */
      dataMessage(cb) {
        if (!this._fin) {
          this._state = GET_INFO;
          return;
        }
        const messageLength = this._messageLength;
        const fragments = this._fragments;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._fragmented = 0;
        this._numFragments = 0;
        this._fragments = [];
        if (this._opcode === 2) {
          let data;
          if (this._binaryType === "nodebuffer") {
            data = concat(fragments, messageLength);
          } else if (this._binaryType === "arraybuffer") {
            data = toArrayBuffer(concat(fragments, messageLength));
          } else if (this._binaryType === "blob") {
            data = new Blob(fragments);
          } else {
            data = fragments;
          }
          if (this._allowSynchronousEvents) {
            this.emit("message", data, true);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", data, true);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        } else {
          const buf = concat(fragments, messageLength);
          if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
            const error = this.createError(
              Error,
              "invalid UTF-8 sequence",
              true,
              1007,
              "WS_ERR_INVALID_UTF8"
            );
            cb(error);
            return;
          }
          if (this._state === INFLATING || this._allowSynchronousEvents) {
            this.emit("message", buf, false);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", buf, false);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        }
      }
      /**
       * Handles a control message.
       *
       * @param {Buffer} data Data to handle
       * @return {(Error|RangeError|undefined)} A possible error
       * @private
       */
      controlMessage(data, cb) {
        if (this._opcode === 8) {
          if (data.length === 0) {
            this._loop = false;
            this.emit("conclude", 1005, EMPTY_BUFFER);
            this.end();
          } else {
            const code = data.readUInt16BE(0);
            if (!isValidStatusCode(code)) {
              const error = this.createError(
                RangeError,
                `invalid status code ${code}`,
                true,
                1002,
                "WS_ERR_INVALID_CLOSE_CODE"
              );
              cb(error);
              return;
            }
            const buf = new FastBuffer(
              data.buffer,
              data.byteOffset + 2,
              data.length - 2
            );
            if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
              const error = this.createError(
                Error,
                "invalid UTF-8 sequence",
                true,
                1007,
                "WS_ERR_INVALID_UTF8"
              );
              cb(error);
              return;
            }
            this._loop = false;
            this.emit("conclude", code, buf);
            this.end();
          }
          this._state = GET_INFO;
          return;
        }
        if (this._allowSynchronousEvents) {
          this.emit(this._opcode === 9 ? "ping" : "pong", data);
          this._state = GET_INFO;
        } else {
          this._state = DEFER_EVENT;
          setImmediate(() => {
            this.emit(this._opcode === 9 ? "ping" : "pong", data);
            this._state = GET_INFO;
            this.startLoop(cb);
          });
        }
      }
      /**
       * Builds an error object.
       *
       * @param {function(new:Error|RangeError)} ErrorCtor The error constructor
       * @param {String} message The error message
       * @param {Boolean} prefix Specifies whether or not to add a default prefix to
       *     `message`
       * @param {Number} statusCode The status code
       * @param {String} errorCode The exposed error code
       * @return {(Error|RangeError)} The error
       * @private
       */
      createError(ErrorCtor, message, prefix, statusCode, errorCode) {
        this._loop = false;
        this._errored = true;
        const err = new ErrorCtor(
          prefix ? `Invalid WebSocket frame: ${message}` : message
        );
        Error.captureStackTrace(err, this.createError);
        err.code = errorCode;
        err[kStatusCode] = statusCode;
        return err;
      }
    };
    module2.exports = Receiver2;
  }
});

// node_modules/ws/lib/sender.js
var require_sender = __commonJS({
  "node_modules/ws/lib/sender.js"(exports2, module2) {
    "use strict";
    var { Duplex } = require("stream");
    var { randomFillSync } = require("crypto");
    var {
      types: { isUint8Array }
    } = require("util");
    var PerMessageDeflate2 = require_permessage_deflate();
    var { EMPTY_BUFFER, kWebSocket, NOOP } = require_constants();
    var { isBlob, isValidStatusCode } = require_validation();
    var { mask: applyMask, toBuffer } = require_buffer_util();
    var kByteLength = Symbol("kByteLength");
    var maskBuffer = Buffer.alloc(4);
    var RANDOM_POOL_SIZE = 8 * 1024;
    var randomPool;
    var randomPoolPointer = RANDOM_POOL_SIZE;
    var DEFAULT = 0;
    var DEFLATING = 1;
    var GET_BLOB_DATA = 2;
    var Sender2 = class _Sender {
      /**
       * Creates a Sender instance.
       *
       * @param {Duplex} socket The connection socket
       * @param {Object} [extensions] An object containing the negotiated extensions
       * @param {Function} [generateMask] The function used to generate the masking
       *     key
       */
      constructor(socket, extensions, generateMask) {
        this._extensions = extensions || {};
        if (generateMask) {
          this._generateMask = generateMask;
          this._maskBuffer = Buffer.alloc(4);
        }
        this._socket = socket;
        this._firstFragment = true;
        this._compress = false;
        this._bufferedBytes = 0;
        this._queue = [];
        this._state = DEFAULT;
        this.onerror = NOOP;
        this[kWebSocket] = void 0;
      }
      /**
       * Frames a piece of data according to the HyBi WebSocket protocol.
       *
       * @param {(Buffer|String)} data The data to frame
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @return {(Buffer|String)[]} The framed data
       * @public
       */
      static frame(data, options) {
        let mask;
        let merge = false;
        let offset = 2;
        let skipMasking = false;
        if (options.mask) {
          mask = options.maskBuffer || maskBuffer;
          if (options.generateMask) {
            options.generateMask(mask);
          } else {
            if (randomPoolPointer === RANDOM_POOL_SIZE) {
              if (randomPool === void 0) {
                randomPool = Buffer.alloc(RANDOM_POOL_SIZE);
              }
              randomFillSync(randomPool, 0, RANDOM_POOL_SIZE);
              randomPoolPointer = 0;
            }
            mask[0] = randomPool[randomPoolPointer++];
            mask[1] = randomPool[randomPoolPointer++];
            mask[2] = randomPool[randomPoolPointer++];
            mask[3] = randomPool[randomPoolPointer++];
          }
          skipMasking = (mask[0] | mask[1] | mask[2] | mask[3]) === 0;
          offset = 6;
        }
        let dataLength;
        if (typeof data === "string") {
          if ((!options.mask || skipMasking) && options[kByteLength] !== void 0) {
            dataLength = options[kByteLength];
          } else {
            data = Buffer.from(data);
            dataLength = data.length;
          }
        } else {
          dataLength = data.length;
          merge = options.mask && options.readOnly && !skipMasking;
        }
        let payloadLength = dataLength;
        if (dataLength >= 65536) {
          offset += 8;
          payloadLength = 127;
        } else if (dataLength > 125) {
          offset += 2;
          payloadLength = 126;
        }
        const target = Buffer.allocUnsafe(merge ? dataLength + offset : offset);
        target[0] = options.fin ? options.opcode | 128 : options.opcode;
        if (options.rsv1) target[0] |= 64;
        target[1] = payloadLength;
        if (payloadLength === 126) {
          target.writeUInt16BE(dataLength, 2);
        } else if (payloadLength === 127) {
          target[2] = target[3] = 0;
          target.writeUIntBE(dataLength, 4, 6);
        }
        if (!options.mask) {
          return dataLength ? [target, data] : [target];
        }
        target[1] |= 128;
        target[offset - 4] = mask[0];
        target[offset - 3] = mask[1];
        target[offset - 2] = mask[2];
        target[offset - 1] = mask[3];
        if (!dataLength) return [target];
        if (skipMasking) return [target, data];
        if (merge) {
          applyMask(data, mask, target, offset, dataLength);
          return [target];
        }
        applyMask(data, mask, data, 0, dataLength);
        return [target, data];
      }
      /**
       * Sends a close message to the other peer.
       *
       * @param {Number} [code] The status code component of the body
       * @param {(String|Buffer)} [data] The message component of the body
       * @param {Boolean} [mask=false] Specifies whether or not to mask the message
       * @param {Function} [cb] Callback
       * @public
       */
      close(code, data, mask, cb) {
        let buf;
        if (code === void 0) {
          buf = EMPTY_BUFFER;
        } else if (typeof code !== "number" || !isValidStatusCode(code)) {
          throw new TypeError("First argument must be a valid error code number");
        } else if (data === void 0 || !data.length) {
          buf = Buffer.allocUnsafe(2);
          buf.writeUInt16BE(code, 0);
        } else {
          const length = Buffer.byteLength(data);
          if (length > 123) {
            throw new RangeError("The message must not be greater than 123 bytes");
          }
          buf = Buffer.allocUnsafe(2 + length);
          buf.writeUInt16BE(code, 0);
          if (typeof data === "string") {
            buf.write(data, 2);
          } else if (isUint8Array(data)) {
            buf.set(data, 2);
          } else {
            throw new TypeError("Second argument must be a string or a Uint8Array");
          }
        }
        const options = {
          [kByteLength]: buf.length,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 8,
          readOnly: false,
          rsv1: false
        };
        if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, buf, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(buf, options), cb);
        }
      }
      /**
       * Sends a ping message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      ping(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 9,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a pong message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      pong(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 10,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a data message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Object} options Options object
       * @param {Boolean} [options.binary=false] Specifies whether `data` is binary
       *     or text
       * @param {Boolean} [options.compress=false] Specifies whether or not to
       *     compress `data`
       * @param {Boolean} [options.fin=false] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Function} [cb] Callback
       * @public
       */
      send(data, options, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        let opcode = options.binary ? 2 : 1;
        let rsv1 = options.compress;
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (this._firstFragment) {
          this._firstFragment = false;
          if (rsv1 && perMessageDeflate && perMessageDeflate.params[perMessageDeflate._isServer ? "server_no_context_takeover" : "client_no_context_takeover"]) {
            rsv1 = byteLength >= perMessageDeflate._threshold;
          }
          this._compress = rsv1;
        } else {
          rsv1 = false;
          opcode = 0;
        }
        if (options.fin) this._firstFragment = true;
        const opts = {
          [kByteLength]: byteLength,
          fin: options.fin,
          generateMask: this._generateMask,
          mask: options.mask,
          maskBuffer: this._maskBuffer,
          opcode,
          readOnly,
          rsv1
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, this._compress, opts, cb]);
          } else {
            this.getBlobData(data, this._compress, opts, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, this._compress, opts, cb]);
        } else {
          this.dispatch(data, this._compress, opts, cb);
        }
      }
      /**
       * Gets the contents of a blob as binary data.
       *
       * @param {Blob} blob The blob
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     the data
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      getBlobData(blob, compress, options, cb) {
        this._bufferedBytes += options[kByteLength];
        this._state = GET_BLOB_DATA;
        blob.arrayBuffer().then((arrayBuffer) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while the blob was being read"
            );
            process.nextTick(callCallbacks, this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          const data = toBuffer(arrayBuffer);
          if (!compress) {
            this._state = DEFAULT;
            this.sendFrame(_Sender.frame(data, options), cb);
            this.dequeue();
          } else {
            this.dispatch(data, compress, options, cb);
          }
        }).catch((err) => {
          process.nextTick(onError, this, err, cb);
        });
      }
      /**
       * Dispatches a message.
       *
       * @param {(Buffer|String)} data The message to send
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     `data`
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      dispatch(data, compress, options, cb) {
        if (!compress) {
          this.sendFrame(_Sender.frame(data, options), cb);
          return;
        }
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        this._bufferedBytes += options[kByteLength];
        this._state = DEFLATING;
        perMessageDeflate.compress(data, options.fin, (_, buf) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while data was being compressed"
            );
            callCallbacks(this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          this._state = DEFAULT;
          options.readOnly = false;
          this.sendFrame(_Sender.frame(buf, options), cb);
          this.dequeue();
        });
      }
      /**
       * Executes queued send operations.
       *
       * @private
       */
      dequeue() {
        while (this._state === DEFAULT && this._queue.length) {
          const params = this._queue.shift();
          this._bufferedBytes -= params[3][kByteLength];
          Reflect.apply(params[0], this, params.slice(1));
        }
      }
      /**
       * Enqueues a send operation.
       *
       * @param {Array} params Send operation parameters.
       * @private
       */
      enqueue(params) {
        this._bufferedBytes += params[3][kByteLength];
        this._queue.push(params);
      }
      /**
       * Sends a frame.
       *
       * @param {(Buffer | String)[]} list The frame to send
       * @param {Function} [cb] Callback
       * @private
       */
      sendFrame(list, cb) {
        if (list.length === 2) {
          this._socket.cork();
          this._socket.write(list[0]);
          this._socket.write(list[1], cb);
          this._socket.uncork();
        } else {
          this._socket.write(list[0], cb);
        }
      }
    };
    module2.exports = Sender2;
    function callCallbacks(sender, err, cb) {
      if (typeof cb === "function") cb(err);
      for (let i = 0; i < sender._queue.length; i++) {
        const params = sender._queue[i];
        const callback = params[params.length - 1];
        if (typeof callback === "function") callback(err);
      }
    }
    function onError(sender, err, cb) {
      callCallbacks(sender, err, cb);
      sender.onerror(err);
    }
  }
});

// node_modules/ws/lib/event-target.js
var require_event_target = __commonJS({
  "node_modules/ws/lib/event-target.js"(exports2, module2) {
    "use strict";
    var { kForOnEventAttribute, kListener } = require_constants();
    var kCode = Symbol("kCode");
    var kData = Symbol("kData");
    var kError = Symbol("kError");
    var kMessage = Symbol("kMessage");
    var kReason = Symbol("kReason");
    var kTarget = Symbol("kTarget");
    var kType = Symbol("kType");
    var kWasClean = Symbol("kWasClean");
    var Event = class {
      /**
       * Create a new `Event`.
       *
       * @param {String} type The name of the event
       * @throws {TypeError} If the `type` argument is not specified
       */
      constructor(type) {
        this[kTarget] = null;
        this[kType] = type;
      }
      /**
       * @type {*}
       */
      get target() {
        return this[kTarget];
      }
      /**
       * @type {String}
       */
      get type() {
        return this[kType];
      }
    };
    Object.defineProperty(Event.prototype, "target", { enumerable: true });
    Object.defineProperty(Event.prototype, "type", { enumerable: true });
    var CloseEvent = class extends Event {
      /**
       * Create a new `CloseEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {Number} [options.code=0] The status code explaining why the
       *     connection was closed
       * @param {String} [options.reason=''] A human-readable string explaining why
       *     the connection was closed
       * @param {Boolean} [options.wasClean=false] Indicates whether or not the
       *     connection was cleanly closed
       */
      constructor(type, options = {}) {
        super(type);
        this[kCode] = options.code === void 0 ? 0 : options.code;
        this[kReason] = options.reason === void 0 ? "" : options.reason;
        this[kWasClean] = options.wasClean === void 0 ? false : options.wasClean;
      }
      /**
       * @type {Number}
       */
      get code() {
        return this[kCode];
      }
      /**
       * @type {String}
       */
      get reason() {
        return this[kReason];
      }
      /**
       * @type {Boolean}
       */
      get wasClean() {
        return this[kWasClean];
      }
    };
    Object.defineProperty(CloseEvent.prototype, "code", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "reason", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "wasClean", { enumerable: true });
    var ErrorEvent = class extends Event {
      /**
       * Create a new `ErrorEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.error=null] The error that generated this event
       * @param {String} [options.message=''] The error message
       */
      constructor(type, options = {}) {
        super(type);
        this[kError] = options.error === void 0 ? null : options.error;
        this[kMessage] = options.message === void 0 ? "" : options.message;
      }
      /**
       * @type {*}
       */
      get error() {
        return this[kError];
      }
      /**
       * @type {String}
       */
      get message() {
        return this[kMessage];
      }
    };
    Object.defineProperty(ErrorEvent.prototype, "error", { enumerable: true });
    Object.defineProperty(ErrorEvent.prototype, "message", { enumerable: true });
    var MessageEvent = class extends Event {
      /**
       * Create a new `MessageEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.data=null] The message content
       */
      constructor(type, options = {}) {
        super(type);
        this[kData] = options.data === void 0 ? null : options.data;
      }
      /**
       * @type {*}
       */
      get data() {
        return this[kData];
      }
    };
    Object.defineProperty(MessageEvent.prototype, "data", { enumerable: true });
    var EventTarget = {
      /**
       * Register an event listener.
       *
       * @param {String} type A string representing the event type to listen for
       * @param {(Function|Object)} handler The listener to add
       * @param {Object} [options] An options object specifies characteristics about
       *     the event listener
       * @param {Boolean} [options.once=false] A `Boolean` indicating that the
       *     listener should be invoked at most once after being added. If `true`,
       *     the listener would be automatically removed when invoked.
       * @public
       */
      addEventListener(type, handler, options = {}) {
        for (const listener of this.listeners(type)) {
          if (!options[kForOnEventAttribute] && listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            return;
          }
        }
        let wrapper;
        if (type === "message") {
          wrapper = function onMessage(data, isBinary) {
            const event = new MessageEvent("message", {
              data: isBinary ? data : data.toString()
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "close") {
          wrapper = function onClose(code, message) {
            const event = new CloseEvent("close", {
              code,
              reason: message.toString(),
              wasClean: this._closeFrameReceived && this._closeFrameSent
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "error") {
          wrapper = function onError(error) {
            const event = new ErrorEvent("error", {
              error,
              message: error.message
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "open") {
          wrapper = function onOpen() {
            const event = new Event("open");
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else {
          return;
        }
        wrapper[kForOnEventAttribute] = !!options[kForOnEventAttribute];
        wrapper[kListener] = handler;
        if (options.once) {
          this.once(type, wrapper);
        } else {
          this.on(type, wrapper);
        }
      },
      /**
       * Remove an event listener.
       *
       * @param {String} type A string representing the event type to remove
       * @param {(Function|Object)} handler The listener to remove
       * @public
       */
      removeEventListener(type, handler) {
        for (const listener of this.listeners(type)) {
          if (listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            this.removeListener(type, listener);
            break;
          }
        }
      }
    };
    module2.exports = {
      CloseEvent,
      ErrorEvent,
      Event,
      EventTarget,
      MessageEvent
    };
    function callListener(listener, thisArg, event) {
      if (typeof listener === "object" && listener.handleEvent) {
        listener.handleEvent.call(listener, event);
      } else {
        listener.call(thisArg, event);
      }
    }
  }
});

// node_modules/ws/lib/extension.js
var require_extension = __commonJS({
  "node_modules/ws/lib/extension.js"(exports2, module2) {
    "use strict";
    var { tokenChars } = require_validation();
    function push(dest, name, elem) {
      if (dest[name] === void 0) dest[name] = [elem];
      else dest[name].push(elem);
    }
    function parse2(header) {
      const offers = /* @__PURE__ */ Object.create(null);
      let params = /* @__PURE__ */ Object.create(null);
      let mustUnescape = false;
      let isEscaping = false;
      let inQuotes = false;
      let extensionName;
      let paramName;
      let start = -1;
      let code = -1;
      let end = -1;
      let i = 0;
      for (; i < header.length; i++) {
        code = header.charCodeAt(i);
        if (extensionName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (i !== 0 && (code === 32 || code === 9)) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            const name = header.slice(start, end);
            if (code === 44) {
              push(offers, name, params);
              params = /* @__PURE__ */ Object.create(null);
            } else {
              extensionName = name;
            }
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else if (paramName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (code === 32 || code === 9) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            push(params, header.slice(start, end), true);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            start = end = -1;
          } else if (code === 61 && start !== -1 && end === -1) {
            paramName = header.slice(start, i);
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else {
          if (isEscaping) {
            if (tokenChars[code] !== 1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (start === -1) start = i;
            else if (!mustUnescape) mustUnescape = true;
            isEscaping = false;
          } else if (inQuotes) {
            if (tokenChars[code] === 1) {
              if (start === -1) start = i;
            } else if (code === 34 && start !== -1) {
              inQuotes = false;
              end = i;
            } else if (code === 92) {
              isEscaping = true;
            } else {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
          } else if (code === 34 && header.charCodeAt(i - 1) === 61) {
            inQuotes = true;
          } else if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (start !== -1 && (code === 32 || code === 9)) {
            if (end === -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            let value = header.slice(start, end);
            if (mustUnescape) {
              value = value.replace(/\\/g, "");
              mustUnescape = false;
            }
            push(params, paramName, value);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            paramName = void 0;
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        }
      }
      if (start === -1 || inQuotes || code === 32 || code === 9) {
        throw new SyntaxError("Unexpected end of input");
      }
      if (end === -1) end = i;
      const token = header.slice(start, end);
      if (extensionName === void 0) {
        push(offers, token, params);
      } else {
        if (paramName === void 0) {
          push(params, token, true);
        } else if (mustUnescape) {
          push(params, paramName, token.replace(/\\/g, ""));
        } else {
          push(params, paramName, token);
        }
        push(offers, extensionName, params);
      }
      return offers;
    }
    function format(extensions) {
      return Object.keys(extensions).map((extension2) => {
        let configurations = extensions[extension2];
        if (!Array.isArray(configurations)) configurations = [configurations];
        return configurations.map((params) => {
          return [extension2].concat(
            Object.keys(params).map((k) => {
              let values = params[k];
              if (!Array.isArray(values)) values = [values];
              return values.map((v) => v === true ? k : `${k}=${v}`).join("; ");
            })
          ).join("; ");
        }).join(", ");
      }).join(", ");
    }
    module2.exports = { format, parse: parse2 };
  }
});

// node_modules/ws/lib/websocket.js
var require_websocket = __commonJS({
  "node_modules/ws/lib/websocket.js"(exports2, module2) {
    "use strict";
    var EventEmitter = require("events");
    var https = require("https");
    var http = require("http");
    var net = require("net");
    var querystring = require("querystring");
    var tls = require("tls");
    var { randomBytes, createHash: createHash2 } = require("crypto");
    var { Duplex, Readable } = require("stream");
    var { URL: URL2 } = require("url");
    var PerMessageDeflate2 = require_permessage_deflate();
    var Receiver2 = require_receiver();
    var Sender2 = require_sender();
    var { isBlob } = require_validation();
    var {
      BINARY_TYPES,
      CLOSE_TIMEOUT,
      EMPTY_BUFFER,
      GUID,
      kForOnEventAttribute,
      kListener,
      kStatusCode,
      kWebSocket,
      NOOP
    } = require_constants();
    var {
      EventTarget: { addEventListener, removeEventListener }
    } = require_event_target();
    var { format, parse: parse2 } = require_extension();
    var { toBuffer } = require_buffer_util();
    var kAborted = Symbol("kAborted");
    var protocolVersions = [8, 13];
    var readyStates = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"];
    var subprotocolRegex = /^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/;
    var WebSocket2 = class _WebSocket extends EventEmitter {
      /**
       * Create a new `WebSocket`.
       *
       * @param {(String|URL)} address The URL to which to connect
       * @param {(String|String[])} [protocols] The subprotocols
       * @param {Object} [options] Connection options
       */
      constructor(address, protocols, options) {
        super();
        this._binaryType = BINARY_TYPES[0];
        this._closeCode = 1006;
        this._closeFrameReceived = false;
        this._closeFrameSent = false;
        this._closeMessage = EMPTY_BUFFER;
        this._closeTimer = null;
        this._errorEmitted = false;
        this._extensions = {};
        this._paused = false;
        this._protocol = "";
        this._readyState = _WebSocket.CONNECTING;
        this._receiver = null;
        this._sender = null;
        this._socket = null;
        if (address !== null) {
          this._bufferedAmount = 0;
          this._isServer = false;
          this._redirects = 0;
          if (protocols === void 0) {
            if (!options || options.protocols === void 0) {
              protocols = [];
            } else if (Array.isArray(options.protocols)) {
              protocols = options.protocols;
            } else {
              protocols = [options.protocols];
            }
          } else if (!Array.isArray(protocols)) {
            if (typeof protocols === "object" && protocols !== null) {
              options = protocols;
              if (options.protocols === void 0) {
                protocols = [];
              } else if (Array.isArray(options.protocols)) {
                protocols = options.protocols;
              } else {
                protocols = [options.protocols];
              }
            } else {
              protocols = [protocols];
            }
          }
          options = initAsClient(this, address, protocols, options);
        } else {
          this._isServer = true;
        }
        if (options.autoPong) {
          this._autoPong = true;
          this._autoPongComplete = () => autoPongComplete(this);
          this._pendingAutoPongs = 0;
          this._maxPendingAutoPongs = options.maxPendingAutoPongs | 0;
        }
        this._closeTimeout = options.closeTimeout;
      }
      /**
       * For historical reasons, the custom "nodebuffer" type is used by the default
       * instead of "blob".
       *
       * @type {String}
       */
      get binaryType() {
        return this._binaryType;
      }
      set binaryType(type) {
        if (!BINARY_TYPES.includes(type)) return;
        this._binaryType = type;
        if (this._receiver) this._receiver._binaryType = type;
      }
      /**
       * @type {Number}
       */
      get bufferedAmount() {
        if (!this._socket) return this._bufferedAmount;
        return this._socket._writableState.length + this._sender._bufferedBytes;
      }
      /**
       * @type {String}
       */
      get extensions() {
        return Object.keys(this._extensions).join();
      }
      /**
       * @type {Boolean}
       */
      get isPaused() {
        return this._paused;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onclose() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onerror() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onopen() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onmessage() {
        return null;
      }
      /**
       * @type {String}
       */
      get protocol() {
        return this._protocol;
      }
      /**
       * @type {Number}
       */
      get readyState() {
        return this._readyState;
      }
      /**
       * @type {String}
       */
      get url() {
        return this._url;
      }
      /**
       * Set up the socket and the internal resources.
       *
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Object} options Options object
       * @param {Boolean} [options.allowSynchronousEvents=false] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message size
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @private
       */
      setSocket(socket, head, options) {
        const receiver = new Receiver2({
          allowSynchronousEvents: options.allowSynchronousEvents,
          binaryType: this.binaryType,
          extensions: this._extensions,
          isServer: this._isServer,
          maxBufferedChunks: options.maxBufferedChunks,
          maxFragments: options.maxFragments,
          maxPayload: options.maxPayload,
          skipUTF8Validation: options.skipUTF8Validation
        });
        const sender = new Sender2(socket, this._extensions, options.generateMask);
        this._receiver = receiver;
        this._sender = sender;
        this._socket = socket;
        receiver[kWebSocket] = this;
        sender[kWebSocket] = this;
        socket[kWebSocket] = this;
        receiver.on("conclude", receiverOnConclude);
        receiver.on("drain", receiverOnDrain);
        receiver.on("error", receiverOnError);
        receiver.on("message", receiverOnMessage);
        receiver.on("ping", receiverOnPing);
        receiver.on("pong", receiverOnPong);
        sender.onerror = senderOnError;
        if (socket.setTimeout) socket.setTimeout(0);
        if (socket.setNoDelay) socket.setNoDelay();
        if (head.length > 0) socket.unshift(head);
        socket.on("close", socketOnClose);
        socket.on("data", socketOnData);
        socket.on("end", socketOnEnd);
        socket.on("error", socketOnError);
        this._readyState = _WebSocket.OPEN;
        this.emit("open");
      }
      /**
       * Emit the `'close'` event.
       *
       * @private
       */
      emitClose() {
        if (!this._socket) {
          this._readyState = _WebSocket.CLOSED;
          this.emit("close", this._closeCode, this._closeMessage);
          return;
        }
        if (this._extensions[PerMessageDeflate2.extensionName]) {
          this._extensions[PerMessageDeflate2.extensionName].cleanup();
        }
        this._receiver.removeAllListeners();
        this._readyState = _WebSocket.CLOSED;
        this.emit("close", this._closeCode, this._closeMessage);
      }
      /**
       * Start a closing handshake.
       *
       *          +----------+   +-----------+   +----------+
       *     - - -|ws.close()|-->|close frame|-->|ws.close()|- - -
       *    |     +----------+   +-----------+   +----------+     |
       *          +----------+   +-----------+         |
       * CLOSING  |ws.close()|<--|close frame|<--+-----+       CLOSING
       *          +----------+   +-----------+   |
       *    |           |                        |   +---+        |
       *                +------------------------+-->|fin| - - - -
       *    |         +---+                      |   +---+
       *     - - - - -|fin|<---------------------+
       *              +---+
       *
       * @param {Number} [code] Status code explaining why the connection is closing
       * @param {(String|Buffer)} [data] The reason why the connection is
       *     closing
       * @public
       */
      close(code, data) {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this.readyState === _WebSocket.CLOSING) {
          if (this._closeFrameSent && (this._closeFrameReceived || this._receiver._writableState.errorEmitted)) {
            this._socket.end();
          }
          return;
        }
        this._sender.close(code, data, !this._isServer, (err) => {
          if (err) return;
          this._closeFrameSent = true;
          if (this._closeFrameReceived || this._receiver._writableState.errorEmitted) {
            this._socket.end();
          }
        });
        this._readyState = _WebSocket.CLOSING;
        setCloseTimer(this);
      }
      /**
       * Pause the socket.
       *
       * @public
       */
      pause() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = true;
        this._socket.pause();
      }
      /**
       * Send a ping.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the ping is sent
       * @public
       */
      ping(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.ping(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Send a pong.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the pong is sent
       * @public
       */
      pong(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.pong(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Resume the socket.
       *
       * @public
       */
      resume() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = false;
        if (!this._receiver._writableState.needDrain) this._socket.resume();
      }
      /**
       * Send a data message.
       *
       * @param {*} data The message to send
       * @param {Object} [options] Options object
       * @param {Boolean} [options.binary] Specifies whether `data` is binary or
       *     text
       * @param {Boolean} [options.compress] Specifies whether or not to compress
       *     `data`
       * @param {Boolean} [options.fin=true] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when data is written out
       * @public
       */
      send(data, options, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof options === "function") {
          cb = options;
          options = {};
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        const opts = {
          binary: typeof data !== "string",
          mask: !this._isServer,
          compress: true,
          fin: true,
          ...options
        };
        if (!this._extensions[PerMessageDeflate2.extensionName]) {
          opts.compress = false;
        }
        this._sender.send(data || EMPTY_BUFFER, opts, cb);
      }
      /**
       * Forcibly close the connection.
       *
       * @public
       */
      terminate() {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this._socket) {
          this._readyState = _WebSocket.CLOSING;
          this._socket.destroy();
        }
      }
    };
    Object.defineProperty(WebSocket2, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2.prototype, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2.prototype, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    [
      "binaryType",
      "bufferedAmount",
      "extensions",
      "isPaused",
      "protocol",
      "readyState",
      "url"
    ].forEach((property) => {
      Object.defineProperty(WebSocket2.prototype, property, { enumerable: true });
    });
    ["open", "error", "close", "message"].forEach((method) => {
      Object.defineProperty(WebSocket2.prototype, `on${method}`, {
        enumerable: true,
        get() {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) return listener[kListener];
          }
          return null;
        },
        set(handler) {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) {
              this.removeListener(method, listener);
              break;
            }
          }
          if (typeof handler !== "function") return;
          this.addEventListener(method, handler, {
            [kForOnEventAttribute]: true
          });
        }
      });
    });
    WebSocket2.prototype.addEventListener = addEventListener;
    WebSocket2.prototype.removeEventListener = removeEventListener;
    module2.exports = WebSocket2;
    function initAsClient(websocket, address, protocols, options) {
      const opts = {
        allowSynchronousEvents: true,
        autoPong: true,
        closeTimeout: CLOSE_TIMEOUT,
        protocolVersion: protocolVersions[1],
        maxBufferedChunks: 256 * 1024,
        maxFragments: 16 * 1024,
        maxPayload: 100 * 1024 * 1024,
        maxPendingAutoPongs: 60,
        skipUTF8Validation: false,
        perMessageDeflate: true,
        followRedirects: false,
        maxRedirects: 10,
        ...options,
        socketPath: void 0,
        hostname: void 0,
        protocol: void 0,
        protocols: void 0,
        timeout: void 0,
        method: "GET",
        host: void 0,
        path: void 0,
        port: void 0
      };
      if (!protocolVersions.includes(opts.protocolVersion)) {
        throw new RangeError(
          `Unsupported protocol version: ${opts.protocolVersion} (supported versions: ${protocolVersions.join(", ")})`
        );
      }
      let parsedUrl;
      if (address instanceof URL2) {
        parsedUrl = address;
      } else {
        try {
          parsedUrl = new URL2(address);
        } catch {
          throw new SyntaxError(`Invalid URL: ${address}`);
        }
      }
      if (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") {
        parsedUrl = new URL2(parsedUrl);
        parsedUrl.protocol = parsedUrl.protocol === "http:" ? "ws:" : "wss:";
      }
      websocket._url = parsedUrl.href;
      const isSecure = parsedUrl.protocol === "wss:";
      const isIpcUrl = parsedUrl.protocol === "ws+unix:";
      let invalidUrlMessage;
      if (parsedUrl.protocol !== "ws:" && !isSecure && !isIpcUrl) {
        invalidUrlMessage = `The URL's protocol must be one of "ws:", "wss:", "http:", "https:", or "ws+unix:"`;
      } else if (isIpcUrl && !parsedUrl.pathname) {
        invalidUrlMessage = "The URL's pathname is empty";
      } else if (parsedUrl.hash) {
        invalidUrlMessage = "The URL contains a fragment identifier";
      }
      if (invalidUrlMessage) {
        const err = new SyntaxError(invalidUrlMessage);
        if (websocket._redirects === 0) {
          throw err;
        } else {
          emitErrorAndClose(websocket, err);
          return;
        }
      }
      const defaultPort = isSecure ? 443 : 80;
      const key = randomBytes(16).toString("base64");
      const request = isSecure ? https.request : http.request;
      const protocolSet = /* @__PURE__ */ new Set();
      let perMessageDeflate;
      opts.createConnection = opts.createConnection || (isSecure ? tlsConnect : netConnect);
      opts.defaultPort = opts.defaultPort || defaultPort;
      opts.port = parsedUrl.port || defaultPort;
      opts.host = parsedUrl.hostname.startsWith("[") ? parsedUrl.hostname.slice(1, -1) : parsedUrl.hostname;
      opts.headers = {
        ...opts.headers,
        "Sec-WebSocket-Version": opts.protocolVersion,
        "Sec-WebSocket-Key": key,
        Connection: "Upgrade",
        Upgrade: "websocket"
      };
      opts.path = parsedUrl.pathname + parsedUrl.search;
      opts.timeout = opts.handshakeTimeout;
      if (opts.perMessageDeflate) {
        perMessageDeflate = new PerMessageDeflate2({
          ...opts.perMessageDeflate,
          isServer: false,
          maxPayload: opts.maxPayload
        });
        opts.headers["Sec-WebSocket-Extensions"] = format({
          [PerMessageDeflate2.extensionName]: perMessageDeflate.offer()
        });
      }
      if (protocols.length) {
        for (const protocol of protocols) {
          if (typeof protocol !== "string" || !subprotocolRegex.test(protocol) || protocolSet.has(protocol)) {
            throw new SyntaxError(
              "An invalid or duplicated subprotocol was specified"
            );
          }
          protocolSet.add(protocol);
        }
        opts.headers["Sec-WebSocket-Protocol"] = protocols.join(",");
      }
      if (opts.origin) {
        if (opts.protocolVersion < 13) {
          opts.headers["Sec-WebSocket-Origin"] = opts.origin;
        } else {
          opts.headers.Origin = opts.origin;
        }
      }
      if (parsedUrl.username || parsedUrl.password) {
        const username = querystring.unescape(parsedUrl.username);
        const password = querystring.unescape(parsedUrl.password);
        opts.auth = `${username}:${password}`;
      }
      if (isIpcUrl) {
        const i = opts.path.indexOf(":");
        if (i === -1) {
          opts.socketPath = opts.path;
          opts.path = "";
        } else {
          opts.socketPath = opts.path.slice(0, i);
          opts.path = opts.path.slice(i + 1);
        }
      }
      let req;
      if (opts.followRedirects) {
        if (websocket._redirects === 0) {
          websocket._originalIpc = isIpcUrl;
          websocket._originalSecure = isSecure;
          websocket._originalHostOrSocketPath = isIpcUrl ? opts.socketPath : parsedUrl.host;
          const headers = options && options.headers;
          options = { ...options, headers: {} };
          if (headers) {
            for (const [key2, value] of Object.entries(headers)) {
              options.headers[key2.toLowerCase()] = value;
            }
          }
        } else if (websocket.listenerCount("redirect") === 0) {
          const isSameHost = isIpcUrl ? websocket._originalIpc ? opts.socketPath === websocket._originalHostOrSocketPath : false : websocket._originalIpc ? false : parsedUrl.host === websocket._originalHostOrSocketPath;
          if (!isSameHost || websocket._originalSecure && !isSecure) {
            delete opts.headers.authorization;
            delete opts.headers.cookie;
            if (!isSameHost) delete opts.headers.host;
            opts.auth = void 0;
          }
        }
        if (opts.auth && !options.headers.authorization) {
          options.headers.authorization = "Basic " + Buffer.from(opts.auth).toString("base64");
        }
        try {
          req = websocket._req = request(opts);
        } catch (err) {
          if (websocket._redirects === 0) throw err;
          emitErrorAndClose(websocket, err);
          return;
        }
        if (websocket._redirects) {
          websocket.emit("redirect", websocket.url, req);
        }
      } else {
        req = websocket._req = request(opts);
      }
      if (opts.timeout) {
        req.on("timeout", () => {
          abortHandshake(websocket, req, "Opening handshake has timed out");
        });
      }
      req.on("error", (err) => {
        if (req === null || req[kAborted]) return;
        req = websocket._req = null;
        emitErrorAndClose(websocket, err);
      });
      req.on("response", (res) => {
        const location = res.headers.location;
        const statusCode = res.statusCode;
        if (location && opts.followRedirects && statusCode >= 300 && statusCode < 400) {
          if (++websocket._redirects > opts.maxRedirects) {
            abortHandshake(websocket, req, "Maximum redirects exceeded");
            return;
          }
          req.abort();
          let addr;
          try {
            addr = new URL2(location, address);
          } catch (e) {
            const err = new SyntaxError(`Invalid URL: ${location}`);
            emitErrorAndClose(websocket, err);
            return;
          }
          initAsClient(websocket, addr, protocols, options);
        } else if (!websocket.emit("unexpected-response", req, res)) {
          abortHandshake(
            websocket,
            req,
            `Unexpected server response: ${res.statusCode}`
          );
        }
      });
      req.on("upgrade", (res, socket, head) => {
        websocket.emit("upgrade", res);
        if (websocket.readyState !== WebSocket2.CONNECTING) return;
        req = websocket._req = null;
        const upgrade = res.headers.upgrade;
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          abortHandshake(websocket, socket, "Invalid Upgrade header");
          return;
        }
        const digest = createHash2("sha1").update(key + GUID).digest("base64");
        if (res.headers["sec-websocket-accept"] !== digest) {
          abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Accept header");
          return;
        }
        const serverProt = res.headers["sec-websocket-protocol"];
        let protError;
        if (serverProt !== void 0) {
          if (!protocolSet.size) {
            protError = "Server sent a subprotocol but none was requested";
          } else if (!protocolSet.has(serverProt)) {
            protError = "Server sent an invalid subprotocol";
          }
        } else if (protocolSet.size) {
          protError = "Server sent no subprotocol";
        }
        if (protError) {
          abortHandshake(websocket, socket, protError);
          return;
        }
        if (serverProt) websocket._protocol = serverProt;
        const secWebSocketExtensions = res.headers["sec-websocket-extensions"];
        if (secWebSocketExtensions !== void 0) {
          if (!perMessageDeflate) {
            const message = "Server sent a Sec-WebSocket-Extensions header but no extension was requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          let extensions;
          try {
            extensions = parse2(secWebSocketExtensions);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          const extensionNames = Object.keys(extensions);
          if (extensionNames.length !== 1 || extensionNames[0] !== PerMessageDeflate2.extensionName) {
            const message = "Server indicated an extension that was not requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          try {
            perMessageDeflate.accept(extensions[PerMessageDeflate2.extensionName]);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          websocket._extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
        }
        websocket.setSocket(socket, head, {
          allowSynchronousEvents: opts.allowSynchronousEvents,
          generateMask: opts.generateMask,
          maxBufferedChunks: opts.maxBufferedChunks,
          maxFragments: opts.maxFragments,
          maxPayload: opts.maxPayload,
          skipUTF8Validation: opts.skipUTF8Validation
        });
      });
      if (opts.finishRequest) {
        opts.finishRequest(req, websocket);
      } else {
        req.end();
      }
      return opts;
    }
    function emitErrorAndClose(websocket, err) {
      websocket._readyState = WebSocket2.CLOSING;
      websocket._errorEmitted = true;
      websocket.emit("error", err);
      websocket.emitClose();
    }
    function netConnect(options) {
      options.path = options.socketPath;
      return net.connect(options);
    }
    function tlsConnect(options) {
      options.path = void 0;
      if (!options.servername && options.servername !== "") {
        options.servername = net.isIP(options.host) ? "" : options.host;
      }
      return tls.connect(options);
    }
    function abortHandshake(websocket, stream, message) {
      websocket._readyState = WebSocket2.CLOSING;
      const err = new Error(message);
      Error.captureStackTrace(err, abortHandshake);
      if (stream.setHeader) {
        stream[kAborted] = true;
        stream.abort();
        if (stream.socket && !stream.socket.destroyed) {
          stream.socket.destroy();
        }
        process.nextTick(emitErrorAndClose, websocket, err);
      } else {
        stream.destroy(err);
        stream.once("error", websocket.emit.bind(websocket, "error"));
        stream.once("close", websocket.emitClose.bind(websocket));
      }
    }
    function sendAfterClose(websocket, data, cb) {
      if (data) {
        const length = isBlob(data) ? data.size : toBuffer(data).length;
        if (websocket._socket) websocket._sender._bufferedBytes += length;
        else websocket._bufferedAmount += length;
      }
      if (cb) {
        const err = new Error(
          `WebSocket is not open: readyState ${websocket.readyState} (${readyStates[websocket.readyState]})`
        );
        process.nextTick(cb, err);
      }
    }
    function receiverOnConclude(code, reason) {
      const websocket = this[kWebSocket];
      websocket._closeFrameReceived = true;
      websocket._closeCode = code;
      if (reason.length === 0) {
        websocket._closeMessage = EMPTY_BUFFER;
      } else {
        websocket._closeMessage = Buffer.allocUnsafeSlow(reason.length);
        websocket._closeMessage.set(reason);
      }
      if (websocket._socket[kWebSocket] === void 0) return;
      websocket._socket.removeListener("data", socketOnData);
      process.nextTick(resume, websocket._socket);
      if (code === 1005) websocket.close();
      else websocket.close(code, reason);
    }
    function receiverOnDrain() {
      const websocket = this[kWebSocket];
      if (!websocket.isPaused) websocket._socket.resume();
    }
    function receiverOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket._socket[kWebSocket] !== void 0) {
        websocket._socket.removeListener("data", socketOnData);
        process.nextTick(resume, websocket._socket);
        websocket.close(err[kStatusCode]);
      }
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function receiverOnFinish() {
      this[kWebSocket].emitClose();
    }
    function receiverOnMessage(data, isBinary) {
      this[kWebSocket].emit("message", data, isBinary);
    }
    function receiverOnPing(data) {
      const websocket = this[kWebSocket];
      if (websocket._autoPong && websocket.readyState === WebSocket2.OPEN) {
        if (websocket._maxPendingAutoPongs > 0 && websocket._pendingAutoPongs >= websocket._maxPendingAutoPongs) {
          websocket.terminate();
        } else {
          websocket._pendingAutoPongs++;
          websocket.pong(data, !this._isServer, websocket._autoPongComplete);
        }
      }
      websocket.emit("ping", data);
    }
    function autoPongComplete(websocket) {
      websocket._pendingAutoPongs--;
    }
    function receiverOnPong(data) {
      this[kWebSocket].emit("pong", data);
    }
    function resume(stream) {
      stream.resume();
    }
    function senderOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket.readyState === WebSocket2.CLOSED) return;
      if (websocket.readyState === WebSocket2.OPEN) {
        websocket._readyState = WebSocket2.CLOSING;
        setCloseTimer(websocket);
      }
      this._socket.end();
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function setCloseTimer(websocket) {
      websocket._closeTimer = setTimeout(
        websocket._socket.destroy.bind(websocket._socket),
        websocket._closeTimeout
      );
    }
    function socketOnClose() {
      const websocket = this[kWebSocket];
      this.removeListener("close", socketOnClose);
      this.removeListener("data", socketOnData);
      this.removeListener("end", socketOnEnd);
      websocket._readyState = WebSocket2.CLOSING;
      if (!this._readableState.endEmitted && !websocket._closeFrameReceived && !websocket._receiver._writableState.errorEmitted && this._readableState.length !== 0) {
        const chunk = this.read(this._readableState.length);
        websocket._receiver.write(chunk);
      }
      websocket._receiver.end();
      this[kWebSocket] = void 0;
      clearTimeout(websocket._closeTimer);
      if (websocket._receiver._writableState.finished || websocket._receiver._writableState.errorEmitted) {
        websocket.emitClose();
      } else {
        websocket._receiver.on("error", receiverOnFinish);
        websocket._receiver.on("finish", receiverOnFinish);
      }
    }
    function socketOnData(chunk) {
      if (!this[kWebSocket]._receiver.write(chunk)) {
        this.pause();
      }
    }
    function socketOnEnd() {
      const websocket = this[kWebSocket];
      websocket._readyState = WebSocket2.CLOSING;
      websocket._receiver.end();
      this.end();
    }
    function socketOnError() {
      const websocket = this[kWebSocket];
      this.removeListener("error", socketOnError);
      this.on("error", NOOP);
      if (websocket) {
        websocket._readyState = WebSocket2.CLOSING;
        this.destroy();
      }
    }
  }
});

// node_modules/ws/lib/stream.js
var require_stream = __commonJS({
  "node_modules/ws/lib/stream.js"(exports2, module2) {
    "use strict";
    var WebSocket2 = require_websocket();
    var { Duplex } = require("stream");
    function emitClose(stream) {
      stream.emit("close");
    }
    function duplexOnEnd() {
      if (!this.destroyed && this._writableState.finished) {
        this.destroy();
      }
    }
    function duplexOnError(err) {
      this.removeListener("error", duplexOnError);
      this.destroy();
      if (this.listenerCount("error") === 0) {
        this.emit("error", err);
      }
    }
    function createWebSocketStream2(ws, options) {
      let terminateOnDestroy = true;
      const duplex = new Duplex({
        ...options,
        autoDestroy: false,
        emitClose: false,
        objectMode: false,
        writableObjectMode: false
      });
      ws.on("message", function message(msg, isBinary) {
        const data = !isBinary && duplex._readableState.objectMode ? msg.toString() : msg;
        if (!duplex.push(data)) ws.pause();
      });
      ws.once("error", function error(err) {
        if (duplex.destroyed) return;
        terminateOnDestroy = false;
        duplex.destroy(err);
      });
      ws.once("close", function close() {
        if (duplex.destroyed) return;
        duplex.push(null);
      });
      duplex._destroy = function(err, callback) {
        if (ws.readyState === ws.CLOSED) {
          callback(err);
          process.nextTick(emitClose, duplex);
          return;
        }
        let called = false;
        ws.once("error", function error(err2) {
          called = true;
          callback(err2);
        });
        ws.once("close", function close() {
          if (!called) callback(err);
          process.nextTick(emitClose, duplex);
        });
        if (terminateOnDestroy) ws.terminate();
      };
      duplex._final = function(callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._final(callback);
          });
          return;
        }
        if (ws._socket === null) return;
        if (ws._socket._writableState.finished) {
          callback();
          if (duplex._readableState.endEmitted) duplex.destroy();
        } else {
          ws._socket.once("finish", function finish() {
            callback();
          });
          ws.close();
        }
      };
      duplex._read = function() {
        if (ws.isPaused) ws.resume();
      };
      duplex._write = function(chunk, encoding, callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._write(chunk, encoding, callback);
          });
          return;
        }
        ws.send(chunk, callback);
      };
      duplex.on("end", duplexOnEnd);
      duplex.on("error", duplexOnError);
      return duplex;
    }
    module2.exports = createWebSocketStream2;
  }
});

// node_modules/ws/lib/subprotocol.js
var require_subprotocol = __commonJS({
  "node_modules/ws/lib/subprotocol.js"(exports2, module2) {
    "use strict";
    var { tokenChars } = require_validation();
    function parse2(header) {
      const protocols = /* @__PURE__ */ new Set();
      let start = -1;
      let end = -1;
      let i = 0;
      for (i; i < header.length; i++) {
        const code = header.charCodeAt(i);
        if (end === -1 && tokenChars[code] === 1) {
          if (start === -1) start = i;
        } else if (i !== 0 && (code === 32 || code === 9)) {
          if (end === -1 && start !== -1) end = i;
        } else if (code === 44) {
          if (start === -1) {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
          if (end === -1) end = i;
          const protocol2 = header.slice(start, end);
          if (protocols.has(protocol2)) {
            throw new SyntaxError(`The "${protocol2}" subprotocol is duplicated`);
          }
          protocols.add(protocol2);
          start = end = -1;
        } else {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }
      }
      if (start === -1 || end !== -1) {
        throw new SyntaxError("Unexpected end of input");
      }
      const protocol = header.slice(start, i);
      if (protocols.has(protocol)) {
        throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
      }
      protocols.add(protocol);
      return protocols;
    }
    module2.exports = { parse: parse2 };
  }
});

// node_modules/ws/lib/websocket-server.js
var require_websocket_server = __commonJS({
  "node_modules/ws/lib/websocket-server.js"(exports2, module2) {
    "use strict";
    var EventEmitter = require("events");
    var http = require("http");
    var { Duplex } = require("stream");
    var { createHash: createHash2 } = require("crypto");
    var extension2 = require_extension();
    var PerMessageDeflate2 = require_permessage_deflate();
    var subprotocol2 = require_subprotocol();
    var WebSocket2 = require_websocket();
    var { CLOSE_TIMEOUT, GUID, kWebSocket } = require_constants();
    var keyRegex = /^[+/0-9A-Za-z]{22}==$/;
    var RUNNING = 0;
    var CLOSING = 1;
    var CLOSED = 2;
    var WebSocketServer2 = class extends EventEmitter {
      /**
       * Create a `WebSocketServer` instance.
       *
       * @param {Object} options Configuration options
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Boolean} [options.autoPong=true] Specifies whether or not to
       *     automatically send a pong in response to a ping
       * @param {Number} [options.backlog=511] The maximum length of the queue of
       *     pending connections
       * @param {Boolean} [options.clientTracking=true] Specifies whether or not to
       *     track clients
       * @param {Number} [options.closeTimeout=30000] Duration in milliseconds to
       *     wait for the closing handshake to finish after `websocket.close()` is
       *     called
       * @param {Function} [options.handleProtocols] A hook to handle protocols
       * @param {String} [options.host] The hostname where to bind the server
       * @param {Number} [options.maxBufferedChunks=262144] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=16384] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=104857600] The maximum allowed message
       *     size
       * @param {Number} [options.maxPendingAutoPongs=60] The maximum number of
       *     pending automatic pongs
       * @param {Boolean} [options.noServer=false] Enable no server mode
       * @param {String} [options.path] Accept only connections matching this path
       * @param {(Boolean|Object)} [options.perMessageDeflate=false] Enable/disable
       *     permessage-deflate
       * @param {Number} [options.port] The port where to bind the server
       * @param {(http.Server|https.Server)} [options.server] A pre-created HTTP/S
       *     server to use
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @param {Function} [options.verifyClient] A hook to reject connections
       * @param {Function} [options.WebSocket=WebSocket] Specifies the `WebSocket`
       *     class to use. It must be the `WebSocket` class or class that extends it
       * @param {Function} [callback] A listener for the `listening` event
       */
      constructor(options, callback) {
        super();
        options = {
          allowSynchronousEvents: true,
          autoPong: true,
          maxBufferedChunks: 256 * 1024,
          maxFragments: 16 * 1024,
          maxPayload: 100 * 1024 * 1024,
          maxPendingAutoPongs: 60,
          skipUTF8Validation: false,
          perMessageDeflate: false,
          handleProtocols: null,
          clientTracking: true,
          closeTimeout: CLOSE_TIMEOUT,
          verifyClient: null,
          noServer: false,
          backlog: null,
          // use default (511 as implemented in net.js)
          server: null,
          host: null,
          path: null,
          port: null,
          WebSocket: WebSocket2,
          ...options
        };
        if (options.port == null && !options.server && !options.noServer || options.port != null && (options.server || options.noServer) || options.server && options.noServer) {
          throw new TypeError(
            'One and only one of the "port", "server", or "noServer" options must be specified'
          );
        }
        if (options.port != null) {
          this._server = http.createServer((req, res) => {
            const body = http.STATUS_CODES[426];
            res.writeHead(426, {
              "Content-Length": body.length,
              "Content-Type": "text/plain"
            });
            res.end(body);
          });
          this._server.listen(
            options.port,
            options.host,
            options.backlog,
            callback
          );
        } else if (options.server) {
          this._server = options.server;
        }
        if (this._server) {
          const emitConnection = this.emit.bind(this, "connection");
          this._removeListeners = addListeners(this._server, {
            listening: this.emit.bind(this, "listening"),
            error: this.emit.bind(this, "error"),
            upgrade: (req, socket, head) => {
              this.handleUpgrade(req, socket, head, emitConnection);
            }
          });
        }
        if (options.perMessageDeflate === true) options.perMessageDeflate = {};
        if (options.clientTracking) {
          this.clients = /* @__PURE__ */ new Set();
          this._shouldEmitClose = false;
        }
        this.options = options;
        this._state = RUNNING;
      }
      /**
       * Returns the bound address, the address family name, and port of the server
       * as reported by the operating system if listening on an IP socket.
       * If the server is listening on a pipe or UNIX domain socket, the name is
       * returned as a string.
       *
       * @return {(Object|String|null)} The address of the server
       * @public
       */
      address() {
        if (this.options.noServer) {
          throw new Error('The server is operating in "noServer" mode');
        }
        if (!this._server) return null;
        return this._server.address();
      }
      /**
       * Stop the server from accepting new connections and emit the `'close'` event
       * when all existing connections are closed.
       *
       * @param {Function} [cb] A one-time listener for the `'close'` event
       * @public
       */
      close(cb) {
        if (this._state === CLOSED) {
          if (cb) {
            this.once("close", () => {
              cb(new Error("The server is not running"));
            });
          }
          process.nextTick(emitClose, this);
          return;
        }
        if (cb) this.once("close", cb);
        if (this._state === CLOSING) return;
        this._state = CLOSING;
        if (this.options.noServer || this.options.server) {
          if (this._server) {
            this._removeListeners();
            this._removeListeners = this._server = null;
          }
          if (this.clients) {
            if (!this.clients.size) {
              process.nextTick(emitClose, this);
            } else {
              this._shouldEmitClose = true;
            }
          } else {
            process.nextTick(emitClose, this);
          }
        } else {
          const server = this._server;
          this._removeListeners();
          this._removeListeners = this._server = null;
          server.close(() => {
            emitClose(this);
          });
        }
      }
      /**
       * See if a given request should be handled by this server instance.
       *
       * @param {http.IncomingMessage} req Request object to inspect
       * @return {Boolean} `true` if the request is valid, else `false`
       * @public
       */
      shouldHandle(req) {
        if (this.options.path) {
          const index = req.url.indexOf("?");
          const pathname = index !== -1 ? req.url.slice(0, index) : req.url;
          if (pathname !== this.options.path) return false;
        }
        return true;
      }
      /**
       * Handle a HTTP Upgrade request.
       *
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @public
       */
      handleUpgrade(req, socket, head, cb) {
        socket.on("error", socketOnError);
        const key = req.headers["sec-websocket-key"];
        const upgrade = req.headers.upgrade;
        const version = req.headers["sec-websocket-version"];
        if (req.method !== "GET") {
          const message = "Invalid HTTP method";
          abortHandshakeOrEmitwsClientError(this, req, socket, 405, message);
          return;
        }
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          const message = "Invalid Upgrade header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (key === void 0 || !keyRegex.test(key)) {
          const message = "Missing or invalid Sec-WebSocket-Key header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (version !== "13" && version !== "8") {
          const message = "Missing or invalid Sec-WebSocket-Version header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message, {
            "Sec-WebSocket-Version": "13, 8"
          });
          return;
        }
        if (!this.shouldHandle(req)) {
          abortHandshake(socket, 400);
          return;
        }
        const secWebSocketProtocol = req.headers["sec-websocket-protocol"];
        let protocols = /* @__PURE__ */ new Set();
        if (secWebSocketProtocol !== void 0) {
          try {
            protocols = subprotocol2.parse(secWebSocketProtocol);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Protocol header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        const secWebSocketExtensions = req.headers["sec-websocket-extensions"];
        const extensions = {};
        if (this.options.perMessageDeflate && secWebSocketExtensions !== void 0) {
          const perMessageDeflate = new PerMessageDeflate2({
            ...this.options.perMessageDeflate,
            isServer: true,
            maxPayload: this.options.maxPayload
          });
          try {
            const offers = extension2.parse(secWebSocketExtensions);
            if (offers[PerMessageDeflate2.extensionName]) {
              perMessageDeflate.accept(offers[PerMessageDeflate2.extensionName]);
              extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
            }
          } catch (err) {
            const message = "Invalid or unacceptable Sec-WebSocket-Extensions header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        if (this.options.verifyClient) {
          const info = {
            origin: req.headers[`${version === "8" ? "sec-websocket-origin" : "origin"}`],
            secure: !!(req.socket.authorized || req.socket.encrypted),
            req
          };
          if (this.options.verifyClient.length === 2) {
            this.options.verifyClient(info, (verified, code, message, headers) => {
              if (!verified) {
                return abortHandshake(socket, code || 401, message, headers);
              }
              this.completeUpgrade(
                extensions,
                key,
                protocols,
                req,
                socket,
                head,
                cb
              );
            });
            return;
          }
          if (!this.options.verifyClient(info)) return abortHandshake(socket, 401);
        }
        this.completeUpgrade(extensions, key, protocols, req, socket, head, cb);
      }
      /**
       * Upgrade the connection to WebSocket.
       *
       * @param {Object} extensions The accepted extensions
       * @param {String} key The value of the `Sec-WebSocket-Key` header
       * @param {Set} protocols The subprotocols
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @throws {Error} If called more than once with the same socket
       * @private
       */
      completeUpgrade(extensions, key, protocols, req, socket, head, cb) {
        if (!socket.readable || !socket.writable) return socket.destroy();
        if (socket[kWebSocket]) {
          throw new Error(
            "server.handleUpgrade() was called more than once with the same socket, possibly due to a misconfiguration"
          );
        }
        if (this._state > RUNNING) return abortHandshake(socket, 503);
        const digest = createHash2("sha1").update(key + GUID).digest("base64");
        const headers = [
          "HTTP/1.1 101 Switching Protocols",
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Accept: ${digest}`
        ];
        const ws = new this.options.WebSocket(null, void 0, this.options);
        if (protocols.size) {
          const protocol = this.options.handleProtocols ? this.options.handleProtocols(protocols, req) : protocols.values().next().value;
          if (protocol) {
            headers.push(`Sec-WebSocket-Protocol: ${protocol}`);
            ws._protocol = protocol;
          }
        }
        if (extensions[PerMessageDeflate2.extensionName]) {
          const params = extensions[PerMessageDeflate2.extensionName].params;
          const value = extension2.format({
            [PerMessageDeflate2.extensionName]: [params]
          });
          headers.push(`Sec-WebSocket-Extensions: ${value}`);
          ws._extensions = extensions;
        }
        this.emit("headers", headers, req);
        socket.write(headers.concat("\r\n").join("\r\n"));
        socket.removeListener("error", socketOnError);
        ws.setSocket(socket, head, {
          allowSynchronousEvents: this.options.allowSynchronousEvents,
          maxBufferedChunks: this.options.maxBufferedChunks,
          maxFragments: this.options.maxFragments,
          maxPayload: this.options.maxPayload,
          skipUTF8Validation: this.options.skipUTF8Validation
        });
        if (this.clients) {
          this.clients.add(ws);
          ws.on("close", () => {
            this.clients.delete(ws);
            if (this._shouldEmitClose && !this.clients.size) {
              process.nextTick(emitClose, this);
            }
          });
        }
        cb(ws, req);
      }
    };
    module2.exports = WebSocketServer2;
    function addListeners(server, map) {
      for (const event of Object.keys(map)) server.on(event, map[event]);
      return function removeListeners() {
        for (const event of Object.keys(map)) {
          server.removeListener(event, map[event]);
        }
      };
    }
    function emitClose(server) {
      server._state = CLOSED;
      server.emit("close");
    }
    function socketOnError() {
      this.destroy();
    }
    function abortHandshake(socket, code, message, headers) {
      message = message || http.STATUS_CODES[code];
      headers = {
        Connection: "close",
        "Content-Type": "text/html",
        "Content-Length": Buffer.byteLength(message),
        ...headers
      };
      socket.once("finish", socket.destroy);
      socket.end(
        `HTTP/1.1 ${code} ${http.STATUS_CODES[code]}\r
` + Object.keys(headers).map((h) => `${h}: ${headers[h]}`).join("\r\n") + "\r\n\r\n" + message
      );
    }
    function abortHandshakeOrEmitwsClientError(server, req, socket, code, message, headers) {
      if (server.listenerCount("wsClientError")) {
        const err = new Error(message);
        Error.captureStackTrace(err, abortHandshakeOrEmitwsClientError);
        server.emit("wsClientError", err, socket, req);
      } else {
        abortHandshake(socket, code, message, headers);
      }
    }
  }
});

// src/extension.ts
var extension_exports = {};
__export(extension_exports, {
  activate: () => activate,
  deactivate: () => deactivate
});
module.exports = __toCommonJS(extension_exports);
var vscode = __toESM(require("vscode"));

// media/fox/manifest.json
var manifest_default = {
  character: "fox-agent",
  atlas: {
    columns: 6,
    rows: 4,
    width: 1536,
    height: 1024,
    cellWidth: 256,
    cellHeight: 256
  },
  frames: {
    idle_01: {
      row: 0,
      column: 0,
      x: 0,
      y: 0,
      width: 256,
      height: 256
    },
    idle_02: {
      row: 0,
      column: 1,
      x: 256,
      y: 0,
      width: 256,
      height: 256
    },
    idle_03: {
      row: 0,
      column: 2,
      x: 512,
      y: 0,
      width: 256,
      height: 256
    },
    yawn_01: {
      row: 0,
      column: 3,
      x: 768,
      y: 0,
      width: 256,
      height: 256
    },
    rest_01: {
      row: 0,
      column: 4,
      x: 1024,
      y: 0,
      width: 256,
      height: 256
    },
    rest_02: {
      row: 0,
      column: 5,
      x: 1280,
      y: 0,
      width: 256,
      height: 256
    },
    walk_01: {
      row: 1,
      column: 0,
      x: 0,
      y: 256,
      width: 256,
      height: 256
    },
    walk_02: {
      row: 1,
      column: 1,
      x: 256,
      y: 256,
      width: 256,
      height: 256
    },
    walk_03: {
      row: 1,
      column: 2,
      x: 512,
      y: 256,
      width: 256,
      height: 256
    },
    walk_04: {
      row: 1,
      column: 3,
      x: 768,
      y: 256,
      width: 256,
      height: 256
    },
    walk_05: {
      row: 1,
      column: 4,
      x: 1024,
      y: 256,
      width: 256,
      height: 256
    },
    walk_06: {
      row: 1,
      column: 5,
      x: 1280,
      y: 256,
      width: 256,
      height: 256
    },
    work_01: {
      row: 2,
      column: 0,
      x: 0,
      y: 512,
      width: 256,
      height: 256
    },
    work_02: {
      row: 2,
      column: 1,
      x: 256,
      y: 512,
      width: 256,
      height: 256
    },
    talk_01: {
      row: 2,
      column: 2,
      x: 512,
      y: 512,
      width: 256,
      height: 256
    },
    talk_02: {
      row: 2,
      column: 3,
      x: 768,
      y: 512,
      width: 256,
      height: 256
    },
    drink_01: {
      row: 2,
      column: 4,
      x: 1024,
      y: 512,
      width: 256,
      height: 256
    },
    drink_02: {
      row: 2,
      column: 5,
      x: 1280,
      y: 512,
      width: 256,
      height: 256
    },
    express_surprised: {
      row: 3,
      column: 0,
      x: 0,
      y: 768,
      width: 256,
      height: 256
    },
    think_01: {
      row: 3,
      column: 1,
      x: 256,
      y: 768,
      width: 256,
      height: 256
    },
    celebrate_01: {
      row: 3,
      column: 2,
      x: 512,
      y: 768,
      width: 256,
      height: 256
    },
    complete_01: {
      row: 3,
      column: 3,
      x: 768,
      y: 768,
      width: 256,
      height: 256
    },
    sleep_01: {
      row: 3,
      column: 4,
      x: 1024,
      y: 768,
      width: 256,
      height: 256
    },
    sleep_02: {
      row: 3,
      column: 5,
      x: 1280,
      y: 768,
      width: 256,
      height: 256
    }
  },
  animations: {
    idle: {
      frames: [
        "idle_01",
        "idle_02",
        "idle_03",
        "idle_02"
      ],
      fps: 3,
      repeat: -1
    },
    walk: {
      frames: [
        "walk_01",
        "walk_02",
        "walk_03",
        "walk_04",
        "walk_05",
        "walk_06"
      ],
      fps: 10,
      repeat: -1
    },
    talk: {
      frames: [
        "talk_01",
        "talk_02"
      ],
      fps: 5,
      repeat: -1
    },
    work: {
      frames: [
        "work_01",
        "work_02"
      ],
      fps: 6,
      repeat: -1
    },
    drink: {
      frames: [
        "drink_01",
        "drink_02"
      ],
      fps: 3,
      repeat: 0
    },
    sleep: {
      frames: [
        "sleep_01",
        "sleep_02"
      ],
      fps: 2,
      repeat: -1
    },
    celebrate: {
      frames: [
        "express_surprised",
        "celebrate_01",
        "complete_01"
      ],
      fps: 4,
      repeat: 0
    },
    rest: {
      frames: [
        "rest_01",
        "rest_02"
      ],
      fps: 2,
      repeat: -1
    },
    think: {
      frames: [
        "think_01"
      ],
      fps: 1,
      repeat: -1
    }
  }
};

// media/gorilla/manifest.json
var manifest_default2 = {
  character: "gorilla-agent",
  atlas: {
    columns: 6,
    rows: 4,
    width: 1536,
    height: 1024,
    cellWidth: 256,
    cellHeight: 256
  },
  frames: {
    idle_01: {
      row: 0,
      column: 0,
      x: 0,
      y: 0,
      width: 256,
      height: 256
    },
    idle_02: {
      row: 0,
      column: 1,
      x: 256,
      y: 0,
      width: 256,
      height: 256
    },
    idle_03: {
      row: 0,
      column: 2,
      x: 512,
      y: 0,
      width: 256,
      height: 256
    },
    yawn_01: {
      row: 0,
      column: 3,
      x: 768,
      y: 0,
      width: 256,
      height: 256
    },
    rest_01: {
      row: 0,
      column: 4,
      x: 1024,
      y: 0,
      width: 256,
      height: 256
    },
    rest_02: {
      row: 0,
      column: 5,
      x: 1280,
      y: 0,
      width: 256,
      height: 256
    },
    walk_01: {
      row: 1,
      column: 0,
      x: 0,
      y: 256,
      width: 256,
      height: 256
    },
    walk_02: {
      row: 1,
      column: 1,
      x: 256,
      y: 256,
      width: 256,
      height: 256
    },
    walk_03: {
      row: 1,
      column: 2,
      x: 512,
      y: 256,
      width: 256,
      height: 256
    },
    walk_04: {
      row: 1,
      column: 3,
      x: 768,
      y: 256,
      width: 256,
      height: 256
    },
    walk_05: {
      row: 1,
      column: 4,
      x: 1024,
      y: 256,
      width: 256,
      height: 256
    },
    walk_06: {
      row: 1,
      column: 5,
      x: 1280,
      y: 256,
      width: 256,
      height: 256
    },
    work_01: {
      row: 2,
      column: 0,
      x: 0,
      y: 512,
      width: 256,
      height: 256
    },
    work_02: {
      row: 2,
      column: 1,
      x: 256,
      y: 512,
      width: 256,
      height: 256
    },
    talk_01: {
      row: 2,
      column: 2,
      x: 512,
      y: 512,
      width: 256,
      height: 256
    },
    talk_02: {
      row: 2,
      column: 3,
      x: 768,
      y: 512,
      width: 256,
      height: 256
    },
    drink_01: {
      row: 2,
      column: 4,
      x: 1024,
      y: 512,
      width: 256,
      height: 256
    },
    drink_02: {
      row: 2,
      column: 5,
      x: 1280,
      y: 512,
      width: 256,
      height: 256
    },
    express_surprised: {
      row: 3,
      column: 0,
      x: 0,
      y: 768,
      width: 256,
      height: 256
    },
    think_01: {
      row: 3,
      column: 1,
      x: 256,
      y: 768,
      width: 256,
      height: 256
    },
    celebrate_01: {
      row: 3,
      column: 2,
      x: 512,
      y: 768,
      width: 256,
      height: 256
    },
    complete_01: {
      row: 3,
      column: 3,
      x: 768,
      y: 768,
      width: 256,
      height: 256
    },
    sleep_01: {
      row: 3,
      column: 4,
      x: 1024,
      y: 768,
      width: 256,
      height: 256
    },
    sleep_02: {
      row: 3,
      column: 5,
      x: 1280,
      y: 768,
      width: 256,
      height: 256
    }
  },
  animations: {
    idle: {
      frames: [
        "idle_01",
        "idle_02",
        "idle_03",
        "idle_02"
      ],
      fps: 3,
      repeat: -1
    },
    walk: {
      frames: [
        "walk_01",
        "walk_02",
        "walk_03",
        "walk_04",
        "walk_05",
        "walk_06"
      ],
      fps: 10,
      repeat: -1
    },
    talk: {
      frames: [
        "talk_01",
        "talk_02"
      ],
      fps: 5,
      repeat: -1
    },
    work: {
      frames: [
        "work_01",
        "work_02"
      ],
      fps: 6,
      repeat: -1
    },
    drink: {
      frames: [
        "drink_01",
        "drink_02"
      ],
      fps: 3,
      repeat: 0
    },
    sleep: {
      frames: [
        "sleep_01",
        "sleep_02"
      ],
      fps: 2,
      repeat: -1
    },
    celebrate: {
      frames: [
        "express_surprised",
        "celebrate_01",
        "complete_01"
      ],
      fps: 4,
      repeat: 0
    },
    rest: {
      frames: [
        "rest_01",
        "rest_02"
      ],
      fps: 2,
      repeat: -1
    },
    think: {
      frames: [
        "think_01"
      ],
      fps: 1,
      repeat: -1
    }
  }
};

// media/panda/manifest.json
var manifest_default3 = {
  character: "panda-agent",
  atlas: {
    columns: 6,
    rows: 4,
    width: 1536,
    height: 1024,
    cellWidth: 256,
    cellHeight: 256
  },
  frames: {
    idle_01: {
      row: 0,
      column: 0,
      x: 0,
      y: 0,
      width: 256,
      height: 256
    },
    idle_02: {
      row: 0,
      column: 1,
      x: 256,
      y: 0,
      width: 256,
      height: 256
    },
    idle_03: {
      row: 0,
      column: 2,
      x: 512,
      y: 0,
      width: 256,
      height: 256
    },
    yawn_01: {
      row: 0,
      column: 3,
      x: 768,
      y: 0,
      width: 256,
      height: 256
    },
    rest_01: {
      row: 0,
      column: 4,
      x: 1024,
      y: 0,
      width: 256,
      height: 256
    },
    rest_02: {
      row: 0,
      column: 5,
      x: 1280,
      y: 0,
      width: 256,
      height: 256
    },
    walk_01: {
      row: 1,
      column: 0,
      x: 0,
      y: 256,
      width: 256,
      height: 256
    },
    walk_02: {
      row: 1,
      column: 1,
      x: 256,
      y: 256,
      width: 256,
      height: 256
    },
    walk_03: {
      row: 1,
      column: 2,
      x: 512,
      y: 256,
      width: 256,
      height: 256
    },
    walk_04: {
      row: 1,
      column: 3,
      x: 768,
      y: 256,
      width: 256,
      height: 256
    },
    walk_05: {
      row: 1,
      column: 4,
      x: 1024,
      y: 256,
      width: 256,
      height: 256
    },
    walk_06: {
      row: 1,
      column: 5,
      x: 1280,
      y: 256,
      width: 256,
      height: 256
    },
    work_01: {
      row: 2,
      column: 0,
      x: 0,
      y: 512,
      width: 256,
      height: 256
    },
    work_02: {
      row: 2,
      column: 1,
      x: 256,
      y: 512,
      width: 256,
      height: 256
    },
    talk_01: {
      row: 2,
      column: 2,
      x: 512,
      y: 512,
      width: 256,
      height: 256
    },
    talk_02: {
      row: 2,
      column: 3,
      x: 768,
      y: 512,
      width: 256,
      height: 256
    },
    drink_01: {
      row: 2,
      column: 4,
      x: 1024,
      y: 512,
      width: 256,
      height: 256
    },
    drink_02: {
      row: 2,
      column: 5,
      x: 1280,
      y: 512,
      width: 256,
      height: 256
    },
    express_surprised: {
      row: 3,
      column: 0,
      x: 0,
      y: 768,
      width: 256,
      height: 256
    },
    think_01: {
      row: 3,
      column: 1,
      x: 256,
      y: 768,
      width: 256,
      height: 256
    },
    celebrate_01: {
      row: 3,
      column: 2,
      x: 512,
      y: 768,
      width: 256,
      height: 256
    },
    complete_01: {
      row: 3,
      column: 3,
      x: 768,
      y: 768,
      width: 256,
      height: 256
    },
    sleep_01: {
      row: 3,
      column: 4,
      x: 1024,
      y: 768,
      width: 256,
      height: 256
    },
    sleep_02: {
      row: 3,
      column: 5,
      x: 1280,
      y: 768,
      width: 256,
      height: 256
    }
  },
  animations: {
    idle: {
      frames: [
        "idle_01",
        "idle_02",
        "idle_03",
        "idle_02"
      ],
      fps: 3,
      repeat: -1
    },
    walk: {
      frames: [
        "walk_01",
        "walk_02",
        "walk_03",
        "walk_04",
        "walk_05",
        "walk_06"
      ],
      fps: 10,
      repeat: -1
    },
    talk: {
      frames: [
        "talk_01",
        "talk_02"
      ],
      fps: 5,
      repeat: -1
    },
    work: {
      frames: [
        "work_01",
        "work_02"
      ],
      fps: 6,
      repeat: -1
    },
    drink: {
      frames: [
        "drink_01",
        "drink_02"
      ],
      fps: 3,
      repeat: 0
    },
    sleep: {
      frames: [
        "sleep_01",
        "sleep_02"
      ],
      fps: 2,
      repeat: -1
    },
    celebrate: {
      frames: [
        "express_surprised",
        "celebrate_01",
        "complete_01"
      ],
      fps: 4,
      repeat: 0
    },
    rest: {
      frames: [
        "rest_01",
        "rest_02"
      ],
      fps: 2,
      repeat: -1
    },
    think: {
      frames: [
        "think_01"
      ],
      fps: 1,
      repeat: -1
    }
  }
};

// media/penguin/manifest.json
var manifest_default4 = {
  character: "penguin-agent",
  atlas: {
    columns: 6,
    rows: 4,
    width: 1536,
    height: 1024,
    cellWidth: 256,
    cellHeight: 256
  },
  frames: {
    idle_01: {
      row: 0,
      column: 0,
      x: 0,
      y: 0,
      width: 256,
      height: 256
    },
    idle_02: {
      row: 0,
      column: 1,
      x: 256,
      y: 0,
      width: 256,
      height: 256
    },
    idle_03: {
      row: 0,
      column: 2,
      x: 512,
      y: 0,
      width: 256,
      height: 256
    },
    yawn_01: {
      row: 0,
      column: 3,
      x: 768,
      y: 0,
      width: 256,
      height: 256
    },
    rest_01: {
      row: 0,
      column: 4,
      x: 1024,
      y: 0,
      width: 256,
      height: 256
    },
    rest_02: {
      row: 0,
      column: 5,
      x: 1280,
      y: 0,
      width: 256,
      height: 256
    },
    walk_01: {
      row: 1,
      column: 0,
      x: 0,
      y: 256,
      width: 256,
      height: 256
    },
    walk_02: {
      row: 1,
      column: 1,
      x: 256,
      y: 256,
      width: 256,
      height: 256
    },
    walk_03: {
      row: 1,
      column: 2,
      x: 512,
      y: 256,
      width: 256,
      height: 256
    },
    walk_04: {
      row: 1,
      column: 3,
      x: 768,
      y: 256,
      width: 256,
      height: 256
    },
    walk_05: {
      row: 1,
      column: 4,
      x: 1024,
      y: 256,
      width: 256,
      height: 256
    },
    walk_06: {
      row: 1,
      column: 5,
      x: 1280,
      y: 256,
      width: 256,
      height: 256
    },
    work_01: {
      row: 2,
      column: 0,
      x: 0,
      y: 512,
      width: 256,
      height: 256
    },
    work_02: {
      row: 2,
      column: 1,
      x: 256,
      y: 512,
      width: 256,
      height: 256
    },
    talk_01: {
      row: 2,
      column: 2,
      x: 512,
      y: 512,
      width: 256,
      height: 256
    },
    talk_02: {
      row: 2,
      column: 3,
      x: 768,
      y: 512,
      width: 256,
      height: 256
    },
    drink_01: {
      row: 2,
      column: 4,
      x: 1024,
      y: 512,
      width: 256,
      height: 256
    },
    drink_02: {
      row: 2,
      column: 5,
      x: 1280,
      y: 512,
      width: 256,
      height: 256
    },
    express_surprised: {
      row: 3,
      column: 0,
      x: 0,
      y: 768,
      width: 256,
      height: 256
    },
    think_01: {
      row: 3,
      column: 1,
      x: 256,
      y: 768,
      width: 256,
      height: 256
    },
    celebrate_01: {
      row: 3,
      column: 2,
      x: 512,
      y: 768,
      width: 256,
      height: 256
    },
    complete_01: {
      row: 3,
      column: 3,
      x: 768,
      y: 768,
      width: 256,
      height: 256
    },
    sleep_01: {
      row: 3,
      column: 4,
      x: 1024,
      y: 768,
      width: 256,
      height: 256
    },
    sleep_02: {
      row: 3,
      column: 5,
      x: 1280,
      y: 768,
      width: 256,
      height: 256
    }
  },
  animations: {
    idle: {
      frames: [
        "idle_01",
        "idle_02",
        "idle_03",
        "idle_02"
      ],
      fps: 3,
      repeat: -1
    },
    walk: {
      frames: [
        "walk_01",
        "walk_02",
        "walk_03",
        "walk_04",
        "walk_05",
        "walk_06"
      ],
      fps: 10,
      repeat: -1
    },
    talk: {
      frames: [
        "talk_01",
        "talk_02"
      ],
      fps: 5,
      repeat: -1
    },
    work: {
      frames: [
        "work_01",
        "work_02"
      ],
      fps: 6,
      repeat: -1
    },
    drink: {
      frames: [
        "drink_01",
        "drink_02"
      ],
      fps: 3,
      repeat: 0
    },
    sleep: {
      frames: [
        "sleep_01",
        "sleep_02"
      ],
      fps: 2,
      repeat: -1
    },
    celebrate: {
      frames: [
        "express_surprised",
        "celebrate_01",
        "complete_01"
      ],
      fps: 4,
      repeat: 0
    },
    rest: {
      frames: [
        "rest_01",
        "rest_02"
      ],
      fps: 2,
      repeat: -1
    },
    think: {
      frames: [
        "think_01"
      ],
      fps: 1,
      repeat: -1
    }
  }
};

// media/rabbit/manifest.json
var manifest_default5 = {
  character: "rabbit-agent",
  atlas: {
    columns: 6,
    rows: 4,
    width: 1536,
    height: 1024,
    cellWidth: 256,
    cellHeight: 256
  },
  frames: {
    idle_01: {
      row: 0,
      column: 0,
      x: 0,
      y: 0,
      width: 256,
      height: 256
    },
    idle_02: {
      row: 0,
      column: 1,
      x: 256,
      y: 0,
      width: 256,
      height: 256
    },
    idle_03: {
      row: 0,
      column: 2,
      x: 512,
      y: 0,
      width: 256,
      height: 256
    },
    yawn_01: {
      row: 0,
      column: 3,
      x: 768,
      y: 0,
      width: 256,
      height: 256
    },
    rest_01: {
      row: 0,
      column: 4,
      x: 1024,
      y: 0,
      width: 256,
      height: 256
    },
    rest_02: {
      row: 0,
      column: 5,
      x: 1280,
      y: 0,
      width: 256,
      height: 256
    },
    walk_01: {
      row: 1,
      column: 0,
      x: 0,
      y: 256,
      width: 256,
      height: 256
    },
    walk_02: {
      row: 1,
      column: 1,
      x: 256,
      y: 256,
      width: 256,
      height: 256
    },
    walk_03: {
      row: 1,
      column: 2,
      x: 512,
      y: 256,
      width: 256,
      height: 256
    },
    walk_04: {
      row: 1,
      column: 3,
      x: 768,
      y: 256,
      width: 256,
      height: 256
    },
    walk_05: {
      row: 1,
      column: 4,
      x: 1024,
      y: 256,
      width: 256,
      height: 256
    },
    walk_06: {
      row: 1,
      column: 5,
      x: 1280,
      y: 256,
      width: 256,
      height: 256
    },
    work_01: {
      row: 2,
      column: 0,
      x: 0,
      y: 512,
      width: 256,
      height: 256
    },
    work_02: {
      row: 2,
      column: 1,
      x: 256,
      y: 512,
      width: 256,
      height: 256
    },
    talk_01: {
      row: 2,
      column: 2,
      x: 512,
      y: 512,
      width: 256,
      height: 256
    },
    talk_02: {
      row: 2,
      column: 3,
      x: 768,
      y: 512,
      width: 256,
      height: 256
    },
    drink_01: {
      row: 2,
      column: 4,
      x: 1024,
      y: 512,
      width: 256,
      height: 256
    },
    drink_02: {
      row: 2,
      column: 5,
      x: 1280,
      y: 512,
      width: 256,
      height: 256
    },
    express_surprised: {
      row: 3,
      column: 0,
      x: 0,
      y: 768,
      width: 256,
      height: 256
    },
    think_01: {
      row: 3,
      column: 1,
      x: 256,
      y: 768,
      width: 256,
      height: 256
    },
    celebrate_01: {
      row: 3,
      column: 2,
      x: 512,
      y: 768,
      width: 256,
      height: 256
    },
    complete_01: {
      row: 3,
      column: 3,
      x: 768,
      y: 768,
      width: 256,
      height: 256
    },
    sleep_01: {
      row: 3,
      column: 4,
      x: 1024,
      y: 768,
      width: 256,
      height: 256
    },
    sleep_02: {
      row: 3,
      column: 5,
      x: 1280,
      y: 768,
      width: 256,
      height: 256
    }
  },
  animations: {
    idle: {
      frames: [
        "idle_01",
        "idle_02",
        "idle_03",
        "idle_02"
      ],
      fps: 3,
      repeat: -1
    },
    walk: {
      frames: [
        "walk_01",
        "walk_02",
        "walk_03",
        "walk_04",
        "walk_05",
        "walk_06"
      ],
      fps: 10,
      repeat: -1
    },
    talk: {
      frames: [
        "talk_01",
        "talk_02"
      ],
      fps: 5,
      repeat: -1
    },
    work: {
      frames: [
        "work_01",
        "work_02"
      ],
      fps: 6,
      repeat: -1
    },
    drink: {
      frames: [
        "drink_01",
        "drink_02"
      ],
      fps: 3,
      repeat: 0
    },
    sleep: {
      frames: [
        "sleep_01",
        "sleep_02"
      ],
      fps: 2,
      repeat: -1
    },
    celebrate: {
      frames: [
        "express_surprised",
        "celebrate_01",
        "complete_01"
      ],
      fps: 4,
      repeat: 0
    },
    rest: {
      frames: [
        "rest_01",
        "rest_02"
      ],
      fps: 2,
      repeat: -1
    },
    think: {
      frames: [
        "think_01"
      ],
      fps: 1,
      repeat: -1
    }
  }
};

// src/agentHost.ts
var import_node_child_process = require("node:child_process");
var import_node_crypto = require("node:crypto");
var import_node_fs = require("node:fs");
var import_node_http = require("node:http");
var import_node_net = require("node:net");
var path = __toESM(require("node:path"));
var import_node_perf_hooks = require("node:perf_hooks");
var import_node_url = require("node:url");
var import_node_util = require("node:util");

// node_modules/ws/wrapper.mjs
var import_stream = __toESM(require_stream(), 1);
var import_extension = __toESM(require_extension(), 1);
var import_permessage_deflate = __toESM(require_permessage_deflate(), 1);
var import_receiver = __toESM(require_receiver(), 1);
var import_sender = __toESM(require_sender(), 1);
var import_subprotocol = __toESM(require_subprotocol(), 1);
var import_websocket = __toESM(require_websocket(), 1);
var import_websocket_server = __toESM(require_websocket_server(), 1);
var wrapper_default = import_websocket.default;

// node_modules/@microsoft/agent-host-protocol/dist/types/common/state.js
var ChannelRecoveryKind;
(function(ChannelRecoveryKind2) {
  ChannelRecoveryKind2["Snapshot"] = "snapshot";
  ChannelRecoveryKind2["Replay"] = "replay";
  ChannelRecoveryKind2["Live"] = "live";
})(ChannelRecoveryKind || (ChannelRecoveryKind = {}));

// node_modules/@microsoft/agent-host-protocol/dist/types/channels-root/state.js
var PolicyState;
(function(PolicyState2) {
  PolicyState2["Enabled"] = "enabled";
  PolicyState2["Disabled"] = "disabled";
  PolicyState2["Unconfigured"] = "unconfigured";
})(PolicyState || (PolicyState = {}));

// node_modules/@microsoft/agent-host-protocol/dist/types/channels-session/state.js
var SessionLifecycle;
(function(SessionLifecycle2) {
  SessionLifecycle2["Creating"] = "creating";
  SessionLifecycle2["Ready"] = "ready";
  SessionLifecycle2["Failed"] = "failed";
})(SessionLifecycle || (SessionLifecycle = {}));
var SessionStatus;
(function(SessionStatus2) {
  SessionStatus2[SessionStatus2["Idle"] = 1] = "Idle";
  SessionStatus2[SessionStatus2["Error"] = 2] = "Error";
  SessionStatus2[SessionStatus2["InProgress"] = 8] = "InProgress";
  SessionStatus2[SessionStatus2["InputNeeded"] = 24] = "InputNeeded";
  SessionStatus2[SessionStatus2["IsRead"] = 32] = "IsRead";
  SessionStatus2[SessionStatus2["IsArchived"] = 64] = "IsArchived";
})(SessionStatus || (SessionStatus = {}));
var SessionOriginKind;
(function(SessionOriginKind2) {
  SessionOriginKind2["Automation"] = "automation";
})(SessionOriginKind || (SessionOriginKind = {}));
var SessionInputRequestKind;
(function(SessionInputRequestKind2) {
  SessionInputRequestKind2["ChatInput"] = "chatInput";
  SessionInputRequestKind2["ToolConfirmation"] = "toolConfirmation";
  SessionInputRequestKind2["ToolClientExecution"] = "toolClientExecution";
  SessionInputRequestKind2["ToolAuthentication"] = "toolAuthentication";
})(SessionInputRequestKind || (SessionInputRequestKind = {}));
var CustomizationType;
(function(CustomizationType2) {
  CustomizationType2["Plugin"] = "plugin";
  CustomizationType2["Directory"] = "directory";
  CustomizationType2["Agent"] = "agent";
  CustomizationType2["Skill"] = "skill";
  CustomizationType2["Prompt"] = "prompt";
  CustomizationType2["Rule"] = "rule";
  CustomizationType2["Hook"] = "hook";
  CustomizationType2["McpServer"] = "mcpServer";
})(CustomizationType || (CustomizationType = {}));
var CustomizationEnablementKind;
(function(CustomizationEnablementKind2) {
  CustomizationEnablementKind2["Global"] = "global";
  CustomizationEnablementKind2["Workspace"] = "workspace";
  CustomizationEnablementKind2["Session"] = "session";
})(CustomizationEnablementKind || (CustomizationEnablementKind = {}));
var CustomizationLoadStatus;
(function(CustomizationLoadStatus2) {
  CustomizationLoadStatus2["Loading"] = "loading";
  CustomizationLoadStatus2["Loaded"] = "loaded";
  CustomizationLoadStatus2["Degraded"] = "degraded";
  CustomizationLoadStatus2["Error"] = "error";
})(CustomizationLoadStatus || (CustomizationLoadStatus = {}));
var McpServerStatus;
(function(McpServerStatus2) {
  McpServerStatus2["Starting"] = "starting";
  McpServerStatus2["Ready"] = "ready";
  McpServerStatus2["AuthRequired"] = "authRequired";
  McpServerStatus2["Error"] = "error";
  McpServerStatus2["Stopped"] = "stopped";
})(McpServerStatus || (McpServerStatus = {}));
var McpAuthRequiredReason;
(function(McpAuthRequiredReason2) {
  McpAuthRequiredReason2["Required"] = "required";
  McpAuthRequiredReason2["Expired"] = "expired";
  McpAuthRequiredReason2["InsufficientScope"] = "insufficientScope";
})(McpAuthRequiredReason || (McpAuthRequiredReason = {}));

// node_modules/@microsoft/agent-host-protocol/dist/types/channels-chat/state.js
var BackgroundWorkKind;
(function(BackgroundWorkKind2) {
  BackgroundWorkKind2["Shell"] = "shell";
  BackgroundWorkKind2["Subagent"] = "subagent";
})(BackgroundWorkKind || (BackgroundWorkKind = {}));
var ChatOriginKind;
(function(ChatOriginKind2) {
  ChatOriginKind2["User"] = "user";
  ChatOriginKind2["Fork"] = "fork";
  ChatOriginKind2["SideChat"] = "sideChat";
  ChatOriginKind2["Tool"] = "tool";
})(ChatOriginKind || (ChatOriginKind = {}));
var ChatInteractivity;
(function(ChatInteractivity2) {
  ChatInteractivity2["Full"] = "full";
  ChatInteractivity2["ReadOnly"] = "read-only";
  ChatInteractivity2["Hidden"] = "hidden";
})(ChatInteractivity || (ChatInteractivity = {}));
var PendingMessageKind;
(function(PendingMessageKind2) {
  PendingMessageKind2["Steering"] = "steering";
  PendingMessageKind2["Queued"] = "queued";
})(PendingMessageKind || (PendingMessageKind = {}));
var ChatInputResponseKind;
(function(ChatInputResponseKind2) {
  ChatInputResponseKind2["Accept"] = "accept";
  ChatInputResponseKind2["Decline"] = "decline";
  ChatInputResponseKind2["Cancel"] = "cancel";
})(ChatInputResponseKind || (ChatInputResponseKind = {}));
var ChatInputQuestionKind;
(function(ChatInputQuestionKind2) {
  ChatInputQuestionKind2["Text"] = "text";
  ChatInputQuestionKind2["Number"] = "number";
  ChatInputQuestionKind2["Integer"] = "integer";
  ChatInputQuestionKind2["Boolean"] = "boolean";
  ChatInputQuestionKind2["SingleSelect"] = "single-select";
  ChatInputQuestionKind2["MultiSelect"] = "multi-select";
})(ChatInputQuestionKind || (ChatInputQuestionKind = {}));
var ChatInputAnswerValueKind;
(function(ChatInputAnswerValueKind2) {
  ChatInputAnswerValueKind2["Text"] = "text";
  ChatInputAnswerValueKind2["Number"] = "number";
  ChatInputAnswerValueKind2["Boolean"] = "boolean";
  ChatInputAnswerValueKind2["Selected"] = "selected";
  ChatInputAnswerValueKind2["SelectedMany"] = "selected-many";
})(ChatInputAnswerValueKind || (ChatInputAnswerValueKind = {}));
var ChatInputAnswerState;
(function(ChatInputAnswerState2) {
  ChatInputAnswerState2["Draft"] = "draft";
  ChatInputAnswerState2["Submitted"] = "submitted";
  ChatInputAnswerState2["Skipped"] = "skipped";
})(ChatInputAnswerState || (ChatInputAnswerState = {}));
var TurnState;
(function(TurnState2) {
  TurnState2["Complete"] = "complete";
  TurnState2["Cancelled"] = "cancelled";
  TurnState2["Error"] = "error";
})(TurnState || (TurnState = {}));
var MessageAttachmentKind;
(function(MessageAttachmentKind2) {
  MessageAttachmentKind2["Simple"] = "simple";
  MessageAttachmentKind2["EmbeddedResource"] = "embeddedResource";
  MessageAttachmentKind2["Resource"] = "resource";
  MessageAttachmentKind2["Annotations"] = "annotations";
  MessageAttachmentKind2["Chat"] = "chat";
})(MessageAttachmentKind || (MessageAttachmentKind = {}));
var MessageKind;
(function(MessageKind2) {
  MessageKind2["User"] = "user";
  MessageKind2["Agent"] = "agent";
  MessageKind2["Tool"] = "tool";
  MessageKind2["Automation"] = "automation";
  MessageKind2["SystemNotification"] = "systemNotification";
})(MessageKind || (MessageKind = {}));
var ResponsePartKind;
(function(ResponsePartKind2) {
  ResponsePartKind2["Markdown"] = "markdown";
  ResponsePartKind2["ContentRef"] = "contentRef";
  ResponsePartKind2["ToolCall"] = "toolCall";
  ResponsePartKind2["Reasoning"] = "reasoning";
  ResponsePartKind2["SystemNotification"] = "systemNotification";
  ResponsePartKind2["InputRequest"] = "inputRequest";
  ResponsePartKind2["Error"] = "error";
})(ResponsePartKind || (ResponsePartKind = {}));
var ToolCallStatus;
(function(ToolCallStatus2) {
  ToolCallStatus2["Streaming"] = "streaming";
  ToolCallStatus2["PendingConfirmation"] = "pending-confirmation";
  ToolCallStatus2["Running"] = "running";
  ToolCallStatus2["AuthRequired"] = "auth-required";
  ToolCallStatus2["PendingResultConfirmation"] = "pending-result-confirmation";
  ToolCallStatus2["Completed"] = "completed";
  ToolCallStatus2["Cancelled"] = "cancelled";
})(ToolCallStatus || (ToolCallStatus = {}));
var ToolCallConfirmationReason;
(function(ToolCallConfirmationReason2) {
  ToolCallConfirmationReason2["NotNeeded"] = "not-needed";
  ToolCallConfirmationReason2["UserAction"] = "user-action";
  ToolCallConfirmationReason2["Setting"] = "setting";
})(ToolCallConfirmationReason || (ToolCallConfirmationReason = {}));
var ToolCallRiskAssessmentKind;
(function(ToolCallRiskAssessmentKind2) {
  ToolCallRiskAssessmentKind2["Judge"] = "judge";
})(ToolCallRiskAssessmentKind || (ToolCallRiskAssessmentKind = {}));
var ToolCallRiskAssessmentStatus;
(function(ToolCallRiskAssessmentStatus2) {
  ToolCallRiskAssessmentStatus2["Loading"] = "loading";
  ToolCallRiskAssessmentStatus2["Complete"] = "complete";
})(ToolCallRiskAssessmentStatus || (ToolCallRiskAssessmentStatus = {}));
var ToolCallCancellationReason;
(function(ToolCallCancellationReason2) {
  ToolCallCancellationReason2["Denied"] = "denied";
  ToolCallCancellationReason2["Skipped"] = "skipped";
  ToolCallCancellationReason2["ResultDenied"] = "result-denied";
})(ToolCallCancellationReason || (ToolCallCancellationReason = {}));
var ConfirmationOptionKind;
(function(ConfirmationOptionKind2) {
  ConfirmationOptionKind2["Approve"] = "approve";
  ConfirmationOptionKind2["Deny"] = "deny";
})(ConfirmationOptionKind || (ConfirmationOptionKind = {}));
var ToolCallContributorKind;
(function(ToolCallContributorKind2) {
  ToolCallContributorKind2["Client"] = "client";
  ToolCallContributorKind2["MCP"] = "mcp";
})(ToolCallContributorKind || (ToolCallContributorKind = {}));
var ToolResultContentType;
(function(ToolResultContentType2) {
  ToolResultContentType2["Text"] = "text";
  ToolResultContentType2["EmbeddedResource"] = "embeddedResource";
  ToolResultContentType2["Resource"] = "resource";
  ToolResultContentType2["FileEdit"] = "fileEdit";
  ToolResultContentType2["Terminal"] = "terminal";
  ToolResultContentType2["Subagent"] = "subagent";
})(ToolResultContentType || (ToolResultContentType = {}));

// node_modules/@microsoft/agent-host-protocol/dist/types/channels-terminal/state.js
var TerminalLifecycleStatus;
(function(TerminalLifecycleStatus2) {
  TerminalLifecycleStatus2["Running"] = "running";
  TerminalLifecycleStatus2["Exited"] = "exited";
})(TerminalLifecycleStatus || (TerminalLifecycleStatus = {}));
var TerminalClaimKind;
(function(TerminalClaimKind2) {
  TerminalClaimKind2["Client"] = "client";
  TerminalClaimKind2["Session"] = "session";
})(TerminalClaimKind || (TerminalClaimKind = {}));

// node_modules/@microsoft/agent-host-protocol/dist/types/channels-changeset/state.js
var ChangesetStatus;
(function(ChangesetStatus2) {
  ChangesetStatus2["Computing"] = "computing";
  ChangesetStatus2["Recomputing"] = "recomputing";
  ChangesetStatus2["Ready"] = "ready";
  ChangesetStatus2["Error"] = "error";
})(ChangesetStatus || (ChangesetStatus = {}));
var ChangesetFileStatus;
(function(ChangesetFileStatus2) {
  ChangesetFileStatus2[ChangesetFileStatus2["Editing"] = 1] = "Editing";
})(ChangesetFileStatus || (ChangesetFileStatus = {}));
var ChangesetOperationStatus;
(function(ChangesetOperationStatus2) {
  ChangesetOperationStatus2["Idle"] = "idle";
  ChangesetOperationStatus2["Running"] = "running";
  ChangesetOperationStatus2["Error"] = "error";
  ChangesetOperationStatus2["Disabled"] = "disabled";
})(ChangesetOperationStatus || (ChangesetOperationStatus = {}));
var ChangesetOperationScope;
(function(ChangesetOperationScope2) {
  ChangesetOperationScope2["Changeset"] = "changeset";
  ChangesetOperationScope2["Resource"] = "resource";
  ChangesetOperationScope2["Range"] = "range";
})(ChangesetOperationScope || (ChangesetOperationScope = {}));

// node_modules/@microsoft/agent-host-protocol/dist/types/channels-resource-watch/state.js
var ResourceChangeType;
(function(ResourceChangeType2) {
  ResourceChangeType2["Added"] = "added";
  ResourceChangeType2["Updated"] = "updated";
  ResourceChangeType2["Deleted"] = "deleted";
})(ResourceChangeType || (ResourceChangeType = {}));

// node_modules/@microsoft/agent-host-protocol/dist/types/channels-automation/state.js
var AutomationOperation;
(function(AutomationOperation2) {
  AutomationOperation2["Update"] = "update";
  AutomationOperation2["Remove"] = "remove";
  AutomationOperation2["Run"] = "run";
})(AutomationOperation || (AutomationOperation = {}));
var AutomationMisfirePolicy;
(function(AutomationMisfirePolicy2) {
  AutomationMisfirePolicy2["Skip"] = "skip";
  AutomationMisfirePolicy2["RunOnce"] = "runOnce";
})(AutomationMisfirePolicy || (AutomationMisfirePolicy = {}));
var AutomationTriggerKind;
(function(AutomationTriggerKind2) {
  AutomationTriggerKind2["Schedule"] = "schedule";
  AutomationTriggerKind2["Event"] = "event";
})(AutomationTriggerKind || (AutomationTriggerKind = {}));
var AutomationDisableConditionKind;
(function(AutomationDisableConditionKind2) {
  AutomationDisableConditionKind2["AfterRuns"] = "afterRuns";
  AutomationDisableConditionKind2["AfterDate"] = "afterDate";
})(AutomationDisableConditionKind || (AutomationDisableConditionKind = {}));

// node_modules/@microsoft/agent-host-protocol/dist/types/channels-automation-run/state.js
var AutomationRunStatus;
(function(AutomationRunStatus2) {
  AutomationRunStatus2["Pending"] = "pending";
  AutomationRunStatus2["Running"] = "running";
  AutomationRunStatus2["Completed"] = "completed";
  AutomationRunStatus2["Failed"] = "failed";
  AutomationRunStatus2["Cancelled"] = "cancelled";
})(AutomationRunStatus || (AutomationRunStatus = {}));
var AutomationRunOriginKind;
(function(AutomationRunOriginKind2) {
  AutomationRunOriginKind2["Manual"] = "manual";
  AutomationRunOriginKind2["Trigger"] = "trigger";
})(AutomationRunOriginKind || (AutomationRunOriginKind = {}));

// node_modules/@microsoft/agent-host-protocol/dist/types/common/actions.js
var ActionType;
(function(ActionType2) {
  ActionType2["RootAgentsChanged"] = "root/agentsChanged";
  ActionType2["RootActiveSessionsChanged"] = "root/activeSessionsChanged";
  ActionType2["SessionReady"] = "session/ready";
  ActionType2["SessionCreationFailed"] = "session/creationFailed";
  ActionType2["SessionChatAdded"] = "session/chatAdded";
  ActionType2["SessionChatRemoved"] = "session/chatRemoved";
  ActionType2["SessionChatUpdated"] = "session/chatUpdated";
  ActionType2["SessionChatsReordered"] = "session/chatsReordered";
  ActionType2["SessionDefaultChatChanged"] = "session/defaultChatChanged";
  ActionType2["ChatTurnStarted"] = "chat/turnStarted";
  ActionType2["ChatDelta"] = "chat/delta";
  ActionType2["ChatResponsePart"] = "chat/responsePart";
  ActionType2["ChatToolCallStart"] = "chat/toolCallStart";
  ActionType2["ChatToolCallDelta"] = "chat/toolCallDelta";
  ActionType2["ChatToolCallReady"] = "chat/toolCallReady";
  ActionType2["ChatToolCallConfirmed"] = "chat/toolCallConfirmed";
  ActionType2["ChatToolCallComplete"] = "chat/toolCallComplete";
  ActionType2["ChatToolCallResultConfirmed"] = "chat/toolCallResultConfirmed";
  ActionType2["ChatToolCallContentChanged"] = "chat/toolCallContentChanged";
  ActionType2["ChatToolCallAuthRequired"] = "chat/toolCallAuthRequired";
  ActionType2["ChatToolCallAuthResolved"] = "chat/toolCallAuthResolved";
  ActionType2["ChatTurnComplete"] = "chat/turnComplete";
  ActionType2["ChatTurnCancelled"] = "chat/turnCancelled";
  ActionType2["ChatError"] = "chat/error";
  ActionType2["ChatTurnResume"] = "chat/turnResume";
  ActionType2["ChatActivityChanged"] = "chat/activityChanged";
  ActionType2["ChatBackgroundWorkSet"] = "chat/backgroundWorkSet";
  ActionType2["ChatBackgroundWorkRemoved"] = "chat/backgroundWorkRemoved";
  ActionType2["ChatMovableChanged"] = "chat/movableChanged";
  ActionType2["ChatChangesetsChanged"] = "chat/changesetsChanged";
  ActionType2["ChatCanvasesChanged"] = "chat/canvasesChanged";
  ActionType2["CanvasStateChanged"] = "canvas/stateChanged";
  ActionType2["ChatWorkingDirectorySet"] = "chat/workingDirectorySet";
  ActionType2["ChatWorkingDirectoryRemoved"] = "chat/workingDirectoryRemoved";
  ActionType2["SessionTitleChanged"] = "session/titleChanged";
  ActionType2["ChatUsage"] = "chat/usage";
  ActionType2["ChatReasoning"] = "chat/reasoning";
  ActionType2["SessionServerToolsChanged"] = "session/serverToolsChanged";
  ActionType2["SessionActiveClientSet"] = "session/activeClientSet";
  ActionType2["SessionActiveClientRemoved"] = "session/activeClientRemoved";
  ActionType2["SessionWorkingDirectorySet"] = "session/workingDirectorySet";
  ActionType2["SessionWorkingDirectoryRemoved"] = "session/workingDirectoryRemoved";
  ActionType2["SessionWorkingDirectoryReplaced"] = "session/workingDirectoryReplaced";
  ActionType2["SessionInputNeededSet"] = "session/inputNeededSet";
  ActionType2["SessionInputNeededRemoved"] = "session/inputNeededRemoved";
  ActionType2["ChatPendingMessageSet"] = "chat/pendingMessageSet";
  ActionType2["ChatPendingMessageRemoved"] = "chat/pendingMessageRemoved";
  ActionType2["ChatQueuedMessagesReordered"] = "chat/queuedMessagesReordered";
  ActionType2["ChatDraftChanged"] = "chat/draftChanged";
  ActionType2["ChatIsReadChanged"] = "chat/isReadChanged";
  ActionType2["ChatIsArchivedChanged"] = "chat/isArchivedChanged";
  ActionType2["ChatConfigChanged"] = "chat/configChanged";
  ActionType2["ChatMoved"] = "chat/moved";
  ActionType2["ChatInputRequested"] = "chat/inputRequested";
  ActionType2["ChatInputAnswerChanged"] = "chat/inputAnswerChanged";
  ActionType2["ChatInputCompleted"] = "chat/inputCompleted";
  ActionType2["SessionCustomizationsChanged"] = "session/customizationsChanged";
  ActionType2["SessionCustomizationToggled"] = "session/customizationToggled";
  ActionType2["SessionCustomizationUpdated"] = "session/customizationUpdated";
  ActionType2["SessionCustomizationRemoved"] = "session/customizationRemoved";
  ActionType2["SessionMcpServerStateChanged"] = "session/mcpServerStateChanged";
  ActionType2["SessionMcpServerStartRequested"] = "session/mcpServerStartRequested";
  ActionType2["SessionMcpServerStopRequested"] = "session/mcpServerStopRequested";
  ActionType2["SessionMcpServerBackgroundRequested"] = "session/mcpServerBackgroundRequested";
  ActionType2["ChatTruncated"] = "chat/truncated";
  ActionType2["ChatTurnsLoaded"] = "chat/turnsLoaded";
  ActionType2["SessionIsReadChanged"] = "session/isReadChanged";
  ActionType2["SessionIsArchivedChanged"] = "session/isArchivedChanged";
  ActionType2["SessionActivityChanged"] = "session/activityChanged";
  ActionType2["SessionChangesetsChanged"] = "session/changesetsChanged";
  ActionType2["SessionConfigChanged"] = "session/configChanged";
  ActionType2["SessionMetaChanged"] = "session/metaChanged";
  ActionType2["ChangesetStatusChanged"] = "changeset/statusChanged";
  ActionType2["ChangesetFileSet"] = "changeset/fileSet";
  ActionType2["ChangesetFileRemoved"] = "changeset/fileRemoved";
  ActionType2["ChangesetFilesReviewChanged"] = "changeset/filesReviewChanged";
  ActionType2["ChangesetContentChanged"] = "changeset/contentChanged";
  ActionType2["ChangesetOperationsChanged"] = "changeset/operationsChanged";
  ActionType2["ChangesetOperationStatusChanged"] = "changeset/operationStatusChanged";
  ActionType2["ChangesetCleared"] = "changeset/cleared";
  ActionType2["AnnotationsSet"] = "annotations/set";
  ActionType2["AnnotationsUpdated"] = "annotations/updated";
  ActionType2["AnnotationsRemoved"] = "annotations/removed";
  ActionType2["AnnotationsEntrySet"] = "annotations/entrySet";
  ActionType2["AnnotationsEntryRemoved"] = "annotations/entryRemoved";
  ActionType2["RootTerminalsChanged"] = "root/terminalsChanged";
  ActionType2["RootConfigChanged"] = "root/configChanged";
  ActionType2["TerminalData"] = "terminal/data";
  ActionType2["TerminalInput"] = "terminal/input";
  ActionType2["TerminalResized"] = "terminal/resized";
  ActionType2["TerminalClaimed"] = "terminal/claimed";
  ActionType2["TerminalTitleChanged"] = "terminal/titleChanged";
  ActionType2["TerminalCwdChanged"] = "terminal/cwdChanged";
  ActionType2["TerminalExited"] = "terminal/exited";
  ActionType2["TerminalCleared"] = "terminal/cleared";
  ActionType2["TerminalCommandDetectionAvailable"] = "terminal/commandDetectionAvailable";
  ActionType2["TerminalCommandExecuted"] = "terminal/commandExecuted";
  ActionType2["TerminalCommandFinished"] = "terminal/commandFinished";
  ActionType2["ResourceWatchChanged"] = "resourceWatch/changed";
  ActionType2["AutomationCreateRequested"] = "automation/createRequested";
  ActionType2["AutomationUpdateRequested"] = "automation/updateRequested";
  ActionType2["AutomationSet"] = "automation/set";
  ActionType2["AutomationRemoved"] = "automation/removed";
  ActionType2["AutomationRunLifecycleChanged"] = "automationRun/lifecycleChanged";
  ActionType2["AutomationRunSessionSet"] = "automationRun/sessionSet";
  ActionType2["AutomationRunSessionRemoved"] = "automationRun/sessionRemoved";
  ActionType2["AutomationRunPrimarySessionChanged"] = "automationRun/primarySessionChanged";
  ActionType2["AutomationRunCancelRequested"] = "automationRun/cancelRequested";
})(ActionType || (ActionType = {}));

// node_modules/@microsoft/agent-host-protocol/dist/types/action-origin.generated.js
var IS_CLIENT_DISPATCHABLE = {
  [ActionType.RootAgentsChanged]: false,
  [ActionType.RootActiveSessionsChanged]: false,
  [ActionType.RootTerminalsChanged]: false,
  [ActionType.RootConfigChanged]: true,
  [ActionType.SessionReady]: false,
  [ActionType.SessionCreationFailed]: false,
  [ActionType.SessionChatAdded]: false,
  [ActionType.SessionChatRemoved]: false,
  [ActionType.SessionChatUpdated]: false,
  [ActionType.SessionChatsReordered]: false,
  [ActionType.SessionDefaultChatChanged]: false,
  [ActionType.SessionTitleChanged]: true,
  [ActionType.SessionServerToolsChanged]: false,
  [ActionType.SessionActiveClientSet]: true,
  [ActionType.SessionActiveClientRemoved]: true,
  [ActionType.SessionWorkingDirectorySet]: true,
  [ActionType.SessionWorkingDirectoryRemoved]: true,
  [ActionType.SessionWorkingDirectoryReplaced]: true,
  [ActionType.SessionInputNeededSet]: false,
  [ActionType.SessionInputNeededRemoved]: false,
  [ActionType.SessionCustomizationsChanged]: false,
  [ActionType.SessionCustomizationToggled]: true,
  [ActionType.SessionCustomizationUpdated]: false,
  [ActionType.SessionCustomizationRemoved]: false,
  [ActionType.SessionMcpServerStateChanged]: false,
  [ActionType.SessionMcpServerStartRequested]: true,
  [ActionType.SessionMcpServerStopRequested]: true,
  [ActionType.SessionMcpServerBackgroundRequested]: true,
  [ActionType.SessionIsReadChanged]: true,
  [ActionType.SessionIsArchivedChanged]: true,
  [ActionType.SessionActivityChanged]: false,
  [ActionType.SessionChangesetsChanged]: false,
  [ActionType.SessionConfigChanged]: true,
  [ActionType.SessionMetaChanged]: false,
  [ActionType.ChatTurnStarted]: true,
  [ActionType.ChatDelta]: false,
  [ActionType.ChatResponsePart]: false,
  [ActionType.ChatToolCallStart]: false,
  [ActionType.ChatToolCallDelta]: false,
  [ActionType.ChatToolCallReady]: false,
  [ActionType.ChatToolCallConfirmed]: true,
  [ActionType.ChatToolCallComplete]: true,
  [ActionType.ChatToolCallResultConfirmed]: true,
  [ActionType.ChatToolCallContentChanged]: true,
  [ActionType.ChatToolCallAuthRequired]: false,
  [ActionType.ChatToolCallAuthResolved]: false,
  [ActionType.ChatTurnComplete]: false,
  [ActionType.ChatTurnCancelled]: true,
  [ActionType.ChatError]: false,
  [ActionType.ChatTurnResume]: true,
  [ActionType.ChatActivityChanged]: false,
  [ActionType.ChatBackgroundWorkSet]: false,
  [ActionType.ChatBackgroundWorkRemoved]: false,
  [ActionType.ChatMovableChanged]: false,
  [ActionType.ChatChangesetsChanged]: false,
  [ActionType.ChatCanvasesChanged]: false,
  [ActionType.CanvasStateChanged]: false,
  [ActionType.ChatWorkingDirectorySet]: true,
  [ActionType.ChatWorkingDirectoryRemoved]: true,
  [ActionType.ChatUsage]: false,
  [ActionType.ChatReasoning]: false,
  [ActionType.ChatPendingMessageSet]: true,
  [ActionType.ChatPendingMessageRemoved]: true,
  [ActionType.ChatQueuedMessagesReordered]: true,
  [ActionType.ChatDraftChanged]: true,
  [ActionType.ChatIsReadChanged]: true,
  [ActionType.ChatIsArchivedChanged]: true,
  [ActionType.ChatConfigChanged]: true,
  [ActionType.ChatMoved]: false,
  [ActionType.ChatInputRequested]: false,
  [ActionType.ChatInputAnswerChanged]: true,
  [ActionType.ChatInputCompleted]: true,
  [ActionType.ChatTruncated]: true,
  [ActionType.ChatTurnsLoaded]: false,
  [ActionType.ChangesetStatusChanged]: false,
  [ActionType.ChangesetFileSet]: false,
  [ActionType.ChangesetFileRemoved]: false,
  [ActionType.ChangesetFilesReviewChanged]: true,
  [ActionType.ChangesetContentChanged]: false,
  [ActionType.ChangesetOperationsChanged]: false,
  [ActionType.ChangesetOperationStatusChanged]: false,
  [ActionType.ChangesetCleared]: false,
  [ActionType.AnnotationsSet]: true,
  [ActionType.AnnotationsUpdated]: true,
  [ActionType.AnnotationsRemoved]: true,
  [ActionType.AnnotationsEntrySet]: true,
  [ActionType.AnnotationsEntryRemoved]: true,
  [ActionType.TerminalData]: false,
  [ActionType.TerminalInput]: true,
  [ActionType.TerminalResized]: true,
  [ActionType.TerminalClaimed]: true,
  [ActionType.TerminalTitleChanged]: true,
  [ActionType.TerminalCwdChanged]: false,
  [ActionType.TerminalExited]: false,
  [ActionType.TerminalCleared]: true,
  [ActionType.TerminalCommandDetectionAvailable]: false,
  [ActionType.TerminalCommandExecuted]: false,
  [ActionType.TerminalCommandFinished]: false,
  [ActionType.ResourceWatchChanged]: false,
  [ActionType.AutomationCreateRequested]: true,
  [ActionType.AutomationUpdateRequested]: true,
  [ActionType.AutomationSet]: false,
  [ActionType.AutomationRemoved]: true,
  [ActionType.AutomationRunLifecycleChanged]: false,
  [ActionType.AutomationRunSessionSet]: false,
  [ActionType.AutomationRunSessionRemoved]: false,
  [ActionType.AutomationRunPrimarySessionChanged]: false,
  [ActionType.AutomationRunCancelRequested]: true
};

// node_modules/@microsoft/agent-host-protocol/dist/types/window-exempt.generated.js
var WINDOW_EXEMPT_METHODS = [
  "channel/credit",
  "tcp/reset",
  "unsubscribe"
];
var windowExemptMethods = new Set(WINDOW_EXEMPT_METHODS);

// node_modules/@microsoft/agent-host-protocol/dist/types/common/commands.js
var PathStyle;
(function(PathStyle2) {
  PathStyle2["Posix"] = "posix";
  PathStyle2["Windows"] = "windows";
})(PathStyle || (PathStyle = {}));
var ReconnectResultType;
(function(ReconnectResultType2) {
  ReconnectResultType2["Replay"] = "replay";
  ReconnectResultType2["Snapshot"] = "snapshot";
})(ReconnectResultType || (ReconnectResultType = {}));
var ContentEncoding;
(function(ContentEncoding2) {
  ContentEncoding2["Base64"] = "base64";
  ContentEncoding2["Utf8"] = "utf-8";
})(ContentEncoding || (ContentEncoding = {}));
var ResourceWriteMode;
(function(ResourceWriteMode2) {
  ResourceWriteMode2["Truncate"] = "truncate";
  ResourceWriteMode2["Append"] = "append";
  ResourceWriteMode2["Insert"] = "insert";
})(ResourceWriteMode || (ResourceWriteMode = {}));
var ResourceType;
(function(ResourceType2) {
  ResourceType2["File"] = "file";
  ResourceType2["Directory"] = "directory";
  ResourceType2["Symlink"] = "symlink";
})(ResourceType || (ResourceType = {}));
var AuthenticateTargetKind;
(function(AuthenticateTargetKind2) {
  AuthenticateTargetKind2["McpServer"] = "mcpServer";
})(AuthenticateTargetKind || (AuthenticateTargetKind = {}));

// node_modules/@microsoft/agent-host-protocol/dist/types/channels-session/commands.js
var CompletionItemKind;
(function(CompletionItemKind2) {
  CompletionItemKind2["UserMessage"] = "userMessage";
})(CompletionItemKind || (CompletionItemKind = {}));

// node_modules/@microsoft/agent-host-protocol/dist/types/channels-chat/commands.js
var ChatSourceKind;
(function(ChatSourceKind2) {
  ChatSourceKind2["Fork"] = "fork";
  ChatSourceKind2["SideChat"] = "sideChat";
})(ChatSourceKind || (ChatSourceKind = {}));
var ChatMoveDestinationKind;
(function(ChatMoveDestinationKind2) {
  ChatMoveDestinationKind2["Session"] = "session";
  ChatMoveDestinationKind2["NewSession"] = "newSession";
})(ChatMoveDestinationKind || (ChatMoveDestinationKind = {}));

// node_modules/@microsoft/agent-host-protocol/dist/types/channels-changeset/commands.js
var ChangesetOperationTargetKind;
(function(ChangesetOperationTargetKind2) {
  ChangesetOperationTargetKind2["Resource"] = "resource";
  ChangesetOperationTargetKind2["Range"] = "range";
})(ChangesetOperationTargetKind || (ChangesetOperationTargetKind = {}));

// node_modules/@microsoft/agent-host-protocol/dist/types/common/notifications.js
var AuthRequiredReason;
(function(AuthRequiredReason2) {
  AuthRequiredReason2["Required"] = "required";
  AuthRequiredReason2["Expired"] = "expired";
})(AuthRequiredReason || (AuthRequiredReason = {}));

// node_modules/@microsoft/agent-host-protocol/dist/types/common/errors.js
var JsonRpcErrorCodes = {
  /** Invalid JSON */
  ParseError: -32700,
  /** Not a valid JSON-RPC request */
  InvalidRequest: -32600,
  /** Unknown method name */
  MethodNotFound: -32601,
  /** Invalid method parameters */
  InvalidParams: -32602,
  /** Unspecified server error */
  InternalError: -32603
};

// node_modules/@microsoft/agent-host-protocol/dist/types/version/registry.js
var SUPPORTED_PROTOCOL_VERSIONS = Object.freeze([
  "1.0.0",
  "0.9.0"
]);
var ACTION_INTRODUCED_IN = {
  [ActionType.RootAgentsChanged]: "0.1.0",
  [ActionType.RootActiveSessionsChanged]: "0.1.0",
  [ActionType.SessionReady]: "0.1.0",
  [ActionType.SessionCreationFailed]: "0.1.0",
  [ActionType.SessionChatAdded]: "0.4.0",
  [ActionType.SessionChatRemoved]: "0.4.0",
  [ActionType.SessionChatUpdated]: "0.4.0",
  [ActionType.SessionChatsReordered]: "0.9.0",
  [ActionType.SessionDefaultChatChanged]: "0.4.0",
  [ActionType.SessionTitleChanged]: "0.1.0",
  [ActionType.SessionServerToolsChanged]: "0.1.0",
  [ActionType.SessionActiveClientSet]: "0.5.0",
  [ActionType.SessionActiveClientRemoved]: "0.5.0",
  [ActionType.SessionWorkingDirectorySet]: "0.7.0",
  [ActionType.SessionWorkingDirectoryRemoved]: "0.7.0",
  [ActionType.SessionWorkingDirectoryReplaced]: "0.8.0",
  [ActionType.SessionInputNeededSet]: "0.5.1",
  [ActionType.SessionInputNeededRemoved]: "0.5.1",
  [ActionType.SessionCustomizationsChanged]: "0.1.0",
  [ActionType.SessionCustomizationToggled]: "0.1.0",
  [ActionType.SessionCustomizationUpdated]: "0.1.0",
  [ActionType.SessionCustomizationRemoved]: "0.2.0",
  [ActionType.SessionMcpServerStateChanged]: "0.3.0",
  [ActionType.SessionMcpServerStartRequested]: "0.5.2",
  [ActionType.SessionMcpServerStopRequested]: "0.5.2",
  [ActionType.SessionMcpServerBackgroundRequested]: "0.9.0",
  [ActionType.SessionIsReadChanged]: "0.1.0",
  [ActionType.SessionIsArchivedChanged]: "0.1.0",
  [ActionType.SessionActivityChanged]: "0.1.0",
  [ActionType.SessionChangesetsChanged]: "0.2.0",
  [ActionType.SessionConfigChanged]: "0.1.0",
  [ActionType.SessionMetaChanged]: "0.1.0",
  [ActionType.ChatTurnStarted]: "0.4.0",
  [ActionType.ChatDelta]: "0.4.0",
  [ActionType.ChatResponsePart]: "0.4.0",
  [ActionType.ChatToolCallStart]: "0.4.0",
  [ActionType.ChatToolCallDelta]: "0.4.0",
  [ActionType.ChatToolCallReady]: "0.4.0",
  [ActionType.ChatToolCallConfirmed]: "0.4.0",
  [ActionType.ChatToolCallComplete]: "0.4.0",
  [ActionType.ChatToolCallResultConfirmed]: "0.4.0",
  [ActionType.ChatToolCallContentChanged]: "0.4.0",
  [ActionType.ChatToolCallAuthRequired]: "0.6.0",
  [ActionType.ChatToolCallAuthResolved]: "0.6.0",
  [ActionType.ChatTurnComplete]: "0.4.0",
  [ActionType.ChatTurnCancelled]: "0.4.0",
  [ActionType.ChatError]: "0.4.0",
  [ActionType.ChatTurnResume]: "0.9.0",
  [ActionType.ChatActivityChanged]: "0.5.0",
  [ActionType.ChatBackgroundWorkSet]: "0.9.0",
  [ActionType.ChatBackgroundWorkRemoved]: "0.9.0",
  [ActionType.ChatMovableChanged]: "0.9.0",
  [ActionType.ChatChangesetsChanged]: "0.9.0",
  [ActionType.ChatCanvasesChanged]: "0.10.0",
  [ActionType.CanvasStateChanged]: "0.10.0",
  [ActionType.ChatWorkingDirectorySet]: "0.7.0",
  [ActionType.ChatWorkingDirectoryRemoved]: "0.7.0",
  [ActionType.ChatUsage]: "0.4.0",
  [ActionType.ChatReasoning]: "0.4.0",
  [ActionType.ChatPendingMessageSet]: "0.4.0",
  [ActionType.ChatPendingMessageRemoved]: "0.4.0",
  [ActionType.ChatQueuedMessagesReordered]: "0.4.0",
  [ActionType.ChatDraftChanged]: "0.5.0",
  [ActionType.ChatIsReadChanged]: "0.9.0",
  [ActionType.ChatIsArchivedChanged]: "0.9.0",
  [ActionType.ChatConfigChanged]: "1.1.0",
  [ActionType.ChatMoved]: "1.1.0",
  [ActionType.ChatInputRequested]: "0.4.0",
  [ActionType.ChatInputAnswerChanged]: "0.4.0",
  [ActionType.ChatInputCompleted]: "0.4.0",
  [ActionType.ChatTruncated]: "0.4.0",
  [ActionType.ChatTurnsLoaded]: "0.5.1",
  [ActionType.ChangesetStatusChanged]: "0.2.0",
  [ActionType.ChangesetFileSet]: "0.2.0",
  [ActionType.ChangesetFileRemoved]: "0.2.0",
  [ActionType.ChangesetFilesReviewChanged]: "0.6.0",
  [ActionType.ChangesetContentChanged]: "0.4.0",
  [ActionType.ChangesetOperationsChanged]: "0.2.0",
  [ActionType.ChangesetOperationStatusChanged]: "0.3.0",
  [ActionType.ChangesetCleared]: "0.2.0",
  [ActionType.AnnotationsSet]: "0.4.0",
  [ActionType.AnnotationsUpdated]: "0.4.0",
  [ActionType.AnnotationsRemoved]: "0.4.0",
  [ActionType.AnnotationsEntrySet]: "0.4.0",
  [ActionType.AnnotationsEntryRemoved]: "0.4.0",
  [ActionType.RootTerminalsChanged]: "0.1.0",
  [ActionType.RootConfigChanged]: "0.1.0",
  [ActionType.TerminalData]: "0.1.0",
  [ActionType.TerminalInput]: "0.1.0",
  [ActionType.TerminalResized]: "0.1.0",
  [ActionType.TerminalClaimed]: "0.1.0",
  [ActionType.TerminalTitleChanged]: "0.1.0",
  [ActionType.TerminalCwdChanged]: "0.1.0",
  [ActionType.TerminalExited]: "0.1.0",
  [ActionType.TerminalCleared]: "0.1.0",
  [ActionType.TerminalCommandDetectionAvailable]: "0.1.0",
  [ActionType.TerminalCommandExecuted]: "0.1.0",
  [ActionType.TerminalCommandFinished]: "0.1.0",
  [ActionType.ResourceWatchChanged]: "0.2.0",
  [ActionType.AutomationCreateRequested]: "0.8.0",
  [ActionType.AutomationUpdateRequested]: "0.8.0",
  [ActionType.AutomationSet]: "0.8.0",
  [ActionType.AutomationRemoved]: "0.8.0",
  [ActionType.AutomationRunLifecycleChanged]: "0.8.0",
  [ActionType.AutomationRunSessionSet]: "0.8.0",
  [ActionType.AutomationRunSessionRemoved]: "0.8.0",
  [ActionType.AutomationRunPrimarySessionChanged]: "0.8.0",
  [ActionType.AutomationRunCancelRequested]: "0.8.0"
};

// node_modules/@microsoft/agent-host-protocol/dist/types/channels-session/reducer.js
var STATUS_ACTIVITY_MASK = (1 << 5) - 1;

// node_modules/@microsoft/agent-host-protocol/dist/types/channels-chat/reducer.js
var STATUS_ACTIVITY_MASK2 = (1 << 5) - 1;

// node_modules/@microsoft/agent-host-protocol/dist/client/async-queue.js
var AsyncBroadcastQueue = class {
  buffer = [];
  /** Absolute logical position of `buffer[0]` (entries below have been dropped). */
  base = 0;
  cursors = /* @__PURE__ */ new Set();
  closed = false;
  bufferLimit;
  constructor(bufferLimit = 4096) {
    this.bufferLimit = bufferLimit;
  }
  /** Whether the queue has been closed. New readers see immediate end-of-stream. */
  get isClosed() {
    return this.closed;
  }
  /** Whether at least one reader is attached. */
  get hasReaders() {
    return this.cursors.size > 0;
  }
  /** Publish a value to every attached reader. */
  publish(value) {
    if (this.closed)
      return;
    this.buffer.push(value);
    if (this.buffer.length > this.bufferLimit) {
      const drop = this.buffer.length - this.bufferLimit;
      this.buffer.splice(0, drop);
      this.base += drop;
      for (const cursor of this.cursors) {
        if (cursor.position < this.base)
          cursor.position = this.base;
      }
    }
    const lastPos = this.base + this.buffer.length - 1;
    for (const cursor of this.cursors) {
      if (cursor.waiter && cursor.position <= lastPos) {
        const idx = cursor.position - this.base;
        const item = this.buffer[idx];
        cursor.position += 1;
        const w = cursor.waiter;
        cursor.waiter = null;
        w.resolve({ value: item, done: false });
      }
    }
    this.trim();
  }
  /**
   * Close the queue. New readers see immediate end-of-stream. Existing
   * readers can still drain values that were published before close;
   * once their cursor reaches the end of the buffer they see end-of-stream.
   */
  close() {
    if (this.closed)
      return;
    this.closed = true;
    for (const cursor of this.cursors) {
      if (cursor.waiter && cursor.position - this.base >= this.buffer.length) {
        const w = cursor.waiter;
        cursor.waiter = null;
        w.resolve({ value: void 0, done: true });
      }
    }
  }
  /** Create a new independent reader. */
  reader() {
    const cursor = {
      position: this.base + this.buffer.length,
      waiter: null,
      detached: this.closed
    };
    if (!this.closed)
      this.cursors.add(cursor);
    const queue = this;
    const detach = () => {
      if (!cursor.detached) {
        cursor.detached = true;
        queue.cursors.delete(cursor);
        queue.trim();
      }
    };
    const iter = {
      [Symbol.asyncIterator]() {
        return this;
      },
      next() {
        if (cursor.detached) {
          return Promise.resolve({ value: void 0, done: true });
        }
        const idx = cursor.position - queue.base;
        if (idx >= 0 && idx < queue.buffer.length) {
          const item = queue.buffer[idx];
          cursor.position += 1;
          queue.trim();
          return Promise.resolve({ value: item, done: false });
        }
        if (queue.closed) {
          return Promise.resolve({ value: void 0, done: true });
        }
        return new Promise((resolve2) => {
          cursor.waiter = { resolve: resolve2 };
        });
      },
      return() {
        detach();
        return Promise.resolve({ value: void 0, done: true });
      }
    };
    return iter;
  }
  [Symbol.asyncIterator]() {
    return this.reader();
  }
  /** Drop buffer entries that every cursor has already consumed. */
  trim() {
    if (this.cursors.size === 0) {
      const dropped = this.buffer.length;
      if (dropped > 0) {
        this.buffer = [];
        this.base += dropped;
      }
      return;
    }
    let minPos = Infinity;
    for (const cursor of this.cursors) {
      if (cursor.position < minPos)
        minPos = cursor.position;
    }
    const drop = minPos - this.base;
    if (drop > 0) {
      this.buffer.splice(0, drop);
      this.base += drop;
    }
  }
};

// node_modules/@microsoft/agent-host-protocol/dist/client/error.js
var AhpClientError = class extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = "AhpClientError";
  }
};
var RpcError = class extends AhpClientError {
  /** JSON-RPC numeric error code. See `JsonRpcErrorCodes` and `AhpErrorCodes`. */
  code;
  /** Optional structured payload included in the response. */
  data;
  constructor(code, message, data) {
    super(`RPC error ${code}: ${message}`);
    this.name = "RpcError";
    this.code = code;
    this.data = data;
  }
};
var RpcTimeoutError = class extends AhpClientError {
  /** The JSON-RPC method name that timed out. */
  method;
  /** The configured timeout in milliseconds that was exceeded. */
  timeoutMs;
  constructor(method, timeoutMs) {
    super(`Request "${method}" timed out after ${timeoutMs}ms`);
    this.name = "RpcTimeoutError";
    this.method = method;
    this.timeoutMs = timeoutMs;
  }
};
var TransportError = class extends AhpClientError {
  /** What kind of transport failure this represents. */
  kind;
  constructor(kind, message, options) {
    super(message, options);
    this.name = "TransportError";
    this.kind = kind;
  }
};
var ClientClosedError = class extends AhpClientError {
  constructor(message = "client shut down") {
    super(message);
    this.name = "ClientClosedError";
  }
};

// node_modules/@microsoft/agent-host-protocol/dist/client/transport.js
function decodeMessage(text) {
  try {
    return JSON.parse(text);
  } catch (cause) {
    throw new TransportError("protocol", `invalid JSON: ${cause.message}`, { cause });
  }
}

// node_modules/@microsoft/agent-host-protocol/dist/client/client.js
var DEFAULT_REQUEST_TIMEOUT_MS = 3e4;
var DEFAULT_SUBSCRIPTION_BUFFER = 4096;
function noop() {
}
var Subscription = class {
  /** Channel URI this subscription is bound to. */
  uri;
  /** @internal */
  inner;
  /** @internal */
  constructor(uri, inner) {
    this.uri = uri;
    this.inner = inner;
  }
  next() {
    return this.inner.next();
  }
  return() {
    return this.inner.return ? this.inner.return() : Promise.resolve({ value: void 0, done: true });
  }
  [Symbol.asyncIterator]() {
    return this;
  }
  /** Terminate this consumer's iterator. Does not unsubscribe server-side. */
  async close() {
    await this.return();
  }
};
function createResourceRequestHandler(handlers) {
  return (async (method, params) => {
    const handler = handlers[method];
    if (!handler) {
      throw new RpcError(JsonRpcErrorCodes.MethodNotFound, `no handler for server method "${method}"`);
    }
    return handler(params);
  });
}
var AhpClient = class {
  transport;
  requestTimeoutMs;
  subscriptionBuffer;
  pending = /* @__PURE__ */ new Map();
  subscriptions = /* @__PURE__ */ new Map();
  allEvents = new AsyncBroadcastQueue();
  stateQueue = new AsyncBroadcastQueue();
  nextRequestId = 1;
  nextClientSeq = 1;
  state = { status: "idle" };
  receiveLoop = null;
  serverRequestHandler = null;
  constructor(transport, config = {}) {
    this.transport = transport;
    const timeout = config.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
    this.requestTimeoutMs = timeout > 0 ? timeout : 0;
    const buffer = config.subscriptionBuffer ?? DEFAULT_SUBSCRIPTION_BUFFER;
    this.subscriptionBuffer = buffer >= 1 ? Math.floor(buffer) : 1;
  }
  /** Current connection state. */
  get connectionState() {
    return this.state;
  }
  /** AsyncIterable stream of connection-state transitions. */
  stateChanges() {
    return this.stateQueue.reader();
  }
  /**
   * Top-level fan-in stream of every inbound event from this client.
   *
   * Each call returns a fresh independent iterator. Events are also
   * delivered to the matching per-URI {@link Subscription}.
   */
  events() {
    return this.allEvents.reader();
  }
  /**
   * Install a handler for server-initiated requests
   * ({@link ServerCommandMap}). If no handler is installed, the client
   * responds with a JSON-RPC `MethodNotFound` error so the server does
   * not leak pending requests.
   */
  setServerRequestHandler(handler) {
    this.serverRequestHandler = handler;
  }
  /**
   * Install typed per-method handlers for inbound server-initiated resource
   * requests ({@link ServerCommandMap}). Sugar over
   * {@link AhpClient.setServerRequestHandler} +
   * {@link createResourceRequestHandler}: a method left undefined is reported
   * to the peer as JSON-RPC `MethodNotFound`. Pass `null` to clear the
   * installed handler.
   */
  setResourceRequestHandlers(handlers) {
    this.setServerRequestHandler(handlers ? createResourceRequestHandler(handlers) : null);
  }
  /**
   * Start the inbound receive loop. Idempotent — calling more than once
   * is a no-op.
   */
  connect() {
    if (this.receiveLoop)
      return;
    this.setState({ status: "connected" });
    this.receiveLoop = this.driveTransport();
  }
  /**
   * Gracefully shut down the client. Closes the transport, rejects every
   * pending request with {@link ClientClosedError}, and terminates all
   * subscription and event streams.
   */
  async shutdown() {
    if (this.state.status === "closing" || this.state.status === "closed")
      return;
    this.setState({ status: "closing" });
    this.tearDown({ type: "shutdown" });
    try {
      await this.transport.close();
    } catch {
    }
    if (this.receiveLoop) {
      try {
        await this.receiveLoop;
      } catch {
      }
    }
  }
  // ─── Typed protocol helpers ────────────────────────────────────────────────
  /**
   * Send the `initialize` handshake. MUST be the first request after
   * {@link AhpClient.connect}.
   */
  async initialize(args) {
    const params = {
      channel: "ahp-root://",
      clientId: args.clientId,
      protocolVersions: [...args.protocolVersions],
      ...args.initialSubscriptions && args.initialSubscriptions.length > 0 ? { initialSubscriptions: [...args.initialSubscriptions] } : {},
      ...args.locale !== void 0 ? { locale: args.locale } : {}
    };
    return this.request("initialize", params);
  }
  /** Re-establish a dropped connection. */
  async reconnect(args) {
    const params = {
      channel: "ahp-root://",
      clientId: args.clientId,
      lastSeenServerSeq: args.lastSeenServerSeq,
      subscriptions: [...args.subscriptions]
    };
    return this.request("reconnect", params);
  }
  /**
   * Subscribe to a URI and obtain a {@link Subscription} that streams
   * subsequent events. The returned subscription is registered locally
   * before the `subscribe` request is sent, so no events delivered during
   * the round-trip are missed.
   */
  async subscribe(uri, options = {}) {
    const subscription = this.attachSubscription(uri);
    try {
      const params = {
        channel: uri,
        ...options.delivery ? { delivery: options.delivery } : {},
        ...options.view ? { view: options.view } : {}
      };
      const result = await this.request("subscribe", params);
      return { result, subscription };
    } catch (err) {
      await subscription.close();
      throw err;
    }
  }
  /**
   * Attach a new local {@link Subscription} without sending a `subscribe`
   * request — use this when the URI was included in `initialSubscriptions`
   * during {@link AhpClient.initialize}, or to add an additional consumer
   * for a URI that is already subscribed.
   *
   * Throws {@link ClientClosedError} after the client has been shut down.
   */
  attachSubscription(uri) {
    this.assertOpen();
    let queue = this.subscriptions.get(uri);
    if (!queue) {
      queue = new AsyncBroadcastQueue(this.subscriptionBuffer);
      this.subscriptions.set(uri, queue);
    }
    return new Subscription(uri, queue.reader());
  }
  /**
   * Send an `unsubscribe` notification and drop the local fan-out for
   * this URI. Any active {@link Subscription} iterators terminate.
   *
   * No-op after the client has been shut down.
   */
  async unsubscribe(uri) {
    if (this.isClosed())
      return;
    const queue = this.subscriptions.get(uri);
    if (queue) {
      this.subscriptions.delete(uri);
      queue.close();
    }
    const params = { channel: uri };
    this.notify("unsubscribe", params);
    return Promise.resolve();
  }
  /**
   * Fire a write-ahead `dispatchAction` notification.
   *
   * If `clientSeq` is omitted, the client uses its internal monotonic
   * counter. If supplied, the counter advances to `max(current,
   * clientSeq + 1)` so subsequent auto-assigned sequences remain
   * monotonic.
   *
   * Throws {@link ClientClosedError} after the client has been shut down.
   */
  dispatch(channel, action, clientSeq) {
    this.assertOpen();
    const seq = clientSeq ?? this.nextClientSeq;
    if (clientSeq !== void 0) {
      if (seq + 1 > this.nextClientSeq)
        this.nextClientSeq = seq + 1;
    } else {
      this.nextClientSeq = seq + 1;
    }
    const params = { channel, clientSeq: seq, action };
    this.notify("dispatchAction", params);
    return { clientSeq: seq };
  }
  /**
   * Protocol-level liveness ping. Useful in browsers, which cannot send
   * WebSocket ping frames directly.
   *
   * `ping` is a connection-level command; its channel is always
   * `ahp-root://`.
   */
  async ping() {
    const params = { channel: "ahp-root://" };
    await this.request("ping", params);
  }
  // ─── Resource commands ─────────────────────────────────────────────────────
  //
  // Typed convenience wrappers over the symmetrical `resource*` family. Each
  // targets the root channel (`ahp-root://`), so callers omit `channel`. The
  // reverse direction — a server calling these on the client — is handled via
  // {@link AhpClient.setResourceRequestHandlers}.
  /** Read the content of a resource by URI (`resourceRead`). */
  async resourceRead(params) {
    return this.request("resourceRead", { ...params, channel: "ahp-root://" });
  }
  /** Write content to a file on the receiver's filesystem (`resourceWrite`). */
  async resourceWrite(params) {
    return this.request("resourceWrite", { ...params, channel: "ahp-root://" });
  }
  /** List directory entries at a file URI (`resourceList`). */
  async resourceList(params) {
    return this.request("resourceList", { ...params, channel: "ahp-root://" });
  }
  /** Copy a resource from one URI to another (`resourceCopy`). */
  async resourceCopy(params) {
    return this.request("resourceCopy", { ...params, channel: "ahp-root://" });
  }
  /** Delete a resource at a URI (`resourceDelete`). */
  async resourceDelete(params) {
    return this.request("resourceDelete", { ...params, channel: "ahp-root://" });
  }
  /** Move (rename) a resource from one URI to another (`resourceMove`). */
  async resourceMove(params) {
    return this.request("resourceMove", { ...params, channel: "ahp-root://" });
  }
  /** Resolve a resource — `stat` + `realpath` (`resourceResolve`). */
  async resourceResolve(params) {
    return this.request("resourceResolve", { ...params, channel: "ahp-root://" });
  }
  /** Create a directory with `mkdir -p` semantics (`resourceMkdir`). */
  async resourceMkdir(params) {
    return this.request("resourceMkdir", { ...params, channel: "ahp-root://" });
  }
  /** Request permission to access a resource (`resourceRequest`). */
  async resourceRequest(params) {
    return this.request("resourceRequest", { ...params, channel: "ahp-root://" });
  }
  /**
   * Create a resource watcher (`createResourceWatch`). Returns the
   * `ahp-resource-watch:/<id>` channel URI; {@link AhpClient.subscribe} to it
   * to receive change events, and {@link AhpClient.unsubscribe} to release the
   * watcher.
   */
  async createResourceWatch(params) {
    return this.request("createResourceWatch", {
      ...params,
      channel: "ahp-root://"
    });
  }
  // ─── Completions commands ──────────────────────────────────────────────────
  /**
   * Request inline completion items for a partially-typed input
   * (`completions`), e.g. to power `@`-mention pickers. Unlike the `resource*`
   * wrappers, the caller-supplied `channel` (the chat URI the completion is
   * scoped to) is preserved. Debounce calls to avoid flooding the server on
   * every keystroke.
   */
  async completions(params) {
    return this.request("completions", params);
  }
  /**
   * Query the server for allowed values of a dynamic session config property
   * (`sessionConfigCompletions`). Targets the root channel, so callers omit
   * `channel`.
   */
  async sessionConfigCompletions(params) {
    return this.request("sessionConfigCompletions", {
      ...params,
      channel: "ahp-root://"
    });
  }
  // ─── Lower-level JSON-RPC ──────────────────────────────────────────────────
  /** Send a JSON-RPC request and await its result. */
  async request(method, params) {
    this.assertOpen();
    const id = this.nextRequestId++;
    const msg = {
      jsonrpc: "2.0",
      id,
      method,
      params
    };
    return new Promise((resolve2, reject) => {
      const pending = {
        resolve: (value) => resolve2(value),
        reject,
        method,
        timer: null
      };
      this.pending.set(id, pending);
      if (this.requestTimeoutMs > 0) {
        pending.timer = setTimeout(() => {
          if (this.pending.delete(id)) {
            reject(new RpcTimeoutError(method, this.requestTimeoutMs));
          }
        }, this.requestTimeoutMs);
      }
      this.sendMessage(msg).catch((err) => {
        if (this.pending.delete(id)) {
          if (pending.timer)
            clearTimeout(pending.timer);
          reject(err);
        }
      });
    });
  }
  /**
   * Send a JSON-RPC notification (fire-and-forget).
   *
   * Throws {@link ClientClosedError} after the client has been shut down.
   * Transport-level send failures surface synchronously via
   * {@link AhpClient.connectionState} (the receive loop also tears down
   * on the next inbound failure).
   */
  notify(method, params) {
    this.assertOpen();
    const msg = {
      jsonrpc: "2.0",
      method,
      params
    };
    this.sendMessage(msg).catch(noop);
  }
  // ─── Internals ─────────────────────────────────────────────────────────────
  isClosed() {
    return this.state.status === "closing" || this.state.status === "closed";
  }
  assertOpen() {
    if (this.isClosed())
      throw new ClientClosedError();
  }
  async sendMessage(msg) {
    try {
      await this.transport.send(msg);
    } catch (err) {
      const te = err instanceof TransportError ? err : new TransportError("io", `transport send failed: ${err.message}`, { cause: err });
      this.tearDown({ type: "transport", error: te });
      throw te;
    }
  }
  setState(next) {
    this.state = next;
    this.stateQueue.publish(next);
  }
  tearDown(reason) {
    if (this.state.status === "closed")
      return;
    this.setState({ status: "closed", reason });
    const failure = reason.type === "shutdown" ? new ClientClosedError() : reason.error;
    for (const [id, pending] of this.pending) {
      if (pending.timer)
        clearTimeout(pending.timer);
      try {
        pending.reject(failure);
      } catch {
      }
      this.pending.delete(id);
    }
    for (const queue of this.subscriptions.values())
      queue.close();
    this.subscriptions.clear();
    this.allEvents.close();
    this.stateQueue.close();
  }
  async driveTransport() {
    try {
      while (this.state.status === "connected") {
        const frame = await this.transport.recv();
        if (frame === null) {
          this.tearDown({ type: "transport", error: new TransportError("closed", "transport closed") });
          return;
        }
        this.handleFrame(frame);
      }
    } catch (err) {
      const te = err instanceof TransportError ? err : new TransportError("io", `transport recv failed: ${err.message}`, { cause: err });
      this.tearDown({ type: "transport", error: te });
    }
  }
  handleFrame(frame) {
    let message;
    try {
      switch (frame.kind) {
        case "parsed":
          message = frame.message;
          break;
        case "text":
          message = decodeMessage(frame.text);
          break;
        case "binary": {
          const text = new TextDecoder("utf-8").decode(frame.data);
          message = decodeMessage(text);
          break;
        }
      }
    } catch (err) {
      console.warn(`AhpClient: malformed inbound frame: ${err.message}`);
      return;
    }
    this.dispatchInbound(message);
  }
  dispatchInbound(message) {
    if ("id" in message && "result" in message) {
      const success = message;
      const pending = this.pending.get(success.id);
      if (pending) {
        this.pending.delete(success.id);
        if (pending.timer)
          clearTimeout(pending.timer);
        pending.resolve(success.result);
      }
      return;
    }
    if ("id" in message && "error" in message) {
      const failure = message;
      const pending = this.pending.get(failure.id);
      if (pending) {
        this.pending.delete(failure.id);
        if (pending.timer)
          clearTimeout(pending.timer);
        pending.reject(new RpcError(failure.error.code, failure.error.message, failure.error.data));
      }
      return;
    }
    if ("id" in message && "method" in message) {
      void this.handleServerRequest(message);
      return;
    }
    if ("method" in message) {
      this.handleNotification(message);
      return;
    }
  }
  async handleServerRequest(req) {
    if (this.serverRequestHandler) {
      try {
        const handler = this.serverRequestHandler;
        const result = await handler(req.method, req.params);
        const response2 = {
          jsonrpc: "2.0",
          id: req.id,
          result
        };
        this.sendMessage(response2).catch(noop);
      } catch (err) {
        const code = err instanceof RpcError ? err.code : JsonRpcErrorCodes.InternalError;
        const message = err instanceof Error ? err.message : String(err);
        const data = err instanceof RpcError ? err.data : void 0;
        const response2 = {
          jsonrpc: "2.0",
          id: req.id,
          error: data !== void 0 ? { code, message, data } : { code, message }
        };
        this.sendMessage(response2).catch(noop);
      }
      return;
    }
    const response = {
      jsonrpc: "2.0",
      id: req.id,
      error: {
        code: JsonRpcErrorCodes.MethodNotFound,
        message: `no handler for server method "${req.method}"`
      }
    };
    this.sendMessage(response).catch(noop);
  }
  handleNotification(n) {
    const params = n.params ?? {};
    const channel = params.channel;
    switch (n.method) {
      case "action": {
        const env2 = n.params;
        this.fanOut(env2.channel, { type: "action", params: env2 });
        break;
      }
      case "root/sessionAdded": {
        const p = n.params;
        this.fanOut(p.channel, { type: "sessionAdded", params: p });
        break;
      }
      case "root/sessionRemoved": {
        const p = n.params;
        this.fanOut(p.channel, { type: "sessionRemoved", params: p });
        break;
      }
      case "root/sessionSummaryChanged": {
        const p = n.params;
        this.fanOut(p.channel, { type: "sessionSummaryChanged", params: p });
        break;
      }
      case "auth/required": {
        const p = n.params;
        this.fanOut(p.channel, { type: "authRequired", params: p });
        break;
      }
      default:
        void channel;
        break;
    }
  }
  fanOut(channel, event) {
    const queue = this.subscriptions.get(channel);
    if (queue)
      queue.publish(event);
    this.allEvents.publish({ channel, event });
  }
};

// src/agentHost.ts
function studioWorkspace(directory) {
  const resolved = path.resolve(directory);
  const key = process.platform === "win32" ? resolved.toLowerCase() : resolved;
  return {
    id: `workspace:${(0, import_node_crypto.createHash)("sha256").update(key).digest("hex")}`,
    name: safeText(path.basename(resolved), 100) ?? path.parse(resolved).root,
    directory: resolved
  };
}
var execFileAsync = (0, import_node_util.promisify)(import_node_child_process.execFile);
var MAX_CATALOG_ENTRIES = 1e3;
var MAX_CATALOG_PAGES = 10;
var MAX_SESSIONS = 40;
var MAX_SESSION_READS = 4;
var MAX_CHATS = 80;
var HOST_READ_BUDGET_MS = 15e3;
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function safeText(value, max = 180) {
  const cleaned = value?.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  return cleaned ? cleaned.slice(0, max) : void 0;
}
function statusFromBits(status) {
  if (status === void 0) return "unknown";
  if ((status & SessionStatus.InputNeeded) === SessionStatus.InputNeeded) return "input";
  if (status & SessionStatus.Error) return "error";
  if (status & SessionStatus.InProgress) return "running";
  if (status & SessionStatus.Idle) return "idle";
  return "unknown";
}
function resolveAgentCli(appRoot, executable = process.execPath, platform = process.platform) {
  if (platform === "win32") {
    const installed = path.join(path.dirname(executable), "bin", "code-tunnel.exe");
    return (0, import_node_fs.existsSync)(installed) ? installed : "code-tunnel.exe";
  }
  const bundled = path.join(appRoot, "bin", "code");
  return (0, import_node_fs.existsSync)(bundled) ? bundled : "code";
}
function parseEndpoints(value) {
  if (!isRecord(value) || !Array.isArray(value.endpoints)) {
    throw new Error("VS Code returned an invalid agent-host discovery response.");
  }
  const endpoints = [];
  let invalid = 0;
  for (const raw of value.endpoints) {
    if (!isRecord(raw) || raw.schemaVersion !== 2 || typeof raw.instanceId !== "string" || typeof raw.connectionToken !== "string" || !isRecord(raw.endpoint)) {
      invalid++;
      continue;
    }
    let address;
    if (raw.endpoint.type === "socket" && typeof raw.endpoint.path === "string") {
      const localPipe = process.platform === "win32" ? raw.endpoint.path.toLowerCase().startsWith("\\\\.\\pipe\\") : path.isAbsolute(raw.endpoint.path);
      if (localPipe) address = { type: "socket", path: raw.endpoint.path };
    } else if (raw.endpoint.type === "tcp" && typeof raw.endpoint.host === "string" && typeof raw.endpoint.port === "number" && Number.isInteger(raw.endpoint.port) && raw.endpoint.port > 0 && raw.endpoint.port <= 65535) {
      const host = raw.endpoint.host.toLowerCase();
      if (["localhost", "127.0.0.1", "::1", "0.0.0.0", "::"].includes(host)) {
        address = {
          type: "tcp",
          host: host === "localhost" || host === "0.0.0.0" ? "127.0.0.1" : host === "::" ? "::1" : host,
          port: raw.endpoint.port
        };
      }
    }
    if (!address) {
      invalid++;
      continue;
    }
    endpoints.push({ instanceId: raw.instanceId, token: raw.connectionToken, address });
  }
  return { endpoints, invalid };
}
async function discover(cli) {
  let stdout;
  try {
    ({ stdout } = await execFileAsync(cli, ["agent", "endpoints", "--log", "off"], {
      timeout: 8e3,
      maxBuffer: 2e6,
      windowsHide: true
    }));
  } catch {
    throw new Error("Could not discover VS Code agent hosts. Check that VS Code 1.146 or newer is installed and its CLI is available.");
  }
  let parsed;
  try {
    parsed = JSON.parse(stdout);
  } catch {
    throw new Error("VS Code returned an invalid agent-host discovery response.");
  }
  return parseEndpoints(parsed);
}
function bytes(data) {
  if (Buffer.isBuffer(data)) return data;
  return Array.isArray(data) ? Buffer.concat(data) : Buffer.from(data);
}
var LocalTransport = class {
  constructor(socket) {
    this.socket = socket;
    socket.on("message", (data, binary) => {
      const dataBytes = bytes(data);
      const frame = binary ? { kind: "binary", data: dataBytes } : { kind: "text", text: dataBytes.toString("utf8") };
      const waiter = this.waiters.shift();
      if (waiter) waiter.resolve(frame);
      else if (this.queue.length < 1024) this.queue.push(frame);
      else {
        this.finish(new Error("Agent host sent too many unprocessed events."));
        this.socket.terminate();
      }
    });
    socket.on("error", () => this.finish(new Error("The local agent host connection failed.")));
    socket.on("close", (code) => this.finish(this.closing || code === 1e3 ? null : new Error("The local agent host connection closed.")));
  }
  queue = [];
  waiters = [];
  ended;
  closing = false;
  send(message) {
    if (this.ended !== void 0) return Promise.reject(new Error("The local agent host connection is closed."));
    const payload = typeof message === "string" ? message : JSON.stringify(message);
    return new Promise((resolve2, reject) => this.socket.send(payload, (error) => {
      if (error) reject(new Error("Could not send a request to the local agent host."));
      else resolve2();
    }));
  }
  recv() {
    const frame = this.queue.shift();
    if (frame) return Promise.resolve(frame);
    if (this.ended instanceof Error) return Promise.reject(this.ended);
    if (this.ended === null) return Promise.resolve(null);
    return new Promise((resolve2, reject) => this.waiters.push({ resolve: resolve2, reject }));
  }
  close() {
    this.closing = true;
    this.finish(null);
    if (this.socket.readyState === wrapper_default.OPEN || this.socket.readyState === wrapper_default.CONNECTING) this.socket.close();
  }
  finish(error) {
    if (this.ended !== void 0) return;
    this.ended = error;
    for (const waiter of this.waiters.splice(0)) {
      if (error) waiter.reject(error);
      else waiter.resolve(null);
    }
  }
};
async function connect(endpoint) {
  const address = endpoint.address;
  const url = new URL(address.type === "socket" ? "ws://localhost/" : `ws://${address.host.includes(":") ? `[${address.host}]` : address.host}:${address.port}/`);
  if (endpoint.token) url.searchParams.set("tkn", endpoint.token);
  let agent;
  if (address.type === "socket") {
    const socketPath = address.path;
    agent = new import_node_http.Agent();
    agent.createConnection = () => (0, import_node_net.createConnection)(socketPath);
  }
  const socket = new wrapper_default(url, {
    handshakeTimeout: 5e3,
    maxPayload: 16e6,
    perMessageDeflate: false,
    ...agent ? { agent } : {}
  });
  await new Promise((resolve2, reject) => {
    const opened = () => {
      cleanup();
      resolve2();
    };
    const failed = () => {
      cleanup();
      reject(new Error("Could not connect to a local agent host."));
    };
    const cleanup = () => {
      socket.off("open", opened);
      socket.off("error", failed);
      socket.off("close", failed);
    };
    socket.once("open", opened);
    socket.once("error", failed);
    socket.once("close", failed);
  });
  const client = new AhpClient(new LocalTransport(socket), { requestTimeoutMs: 5e3 });
  client.connect();
  try {
    await client.initialize({ clientId: `agent-studio-${(0, import_node_crypto.randomUUID)()}`, protocolVersions: SUPPORTED_PROTOCOL_VERSIONS });
    return client;
  } catch (error) {
    await client.shutdown();
    throw error;
  }
}
function matchesWorkspace(session, workspaces) {
  if (!workspaces.length) return true;
  return (session.workingDirectories ?? []).some((directory) => {
    let localPath;
    try {
      localPath = (0, import_node_url.fileURLToPath)(directory);
    } catch {
      return false;
    }
    return workspaces.some((workspace2) => {
      const root = path.resolve(workspace2);
      const candidate = path.resolve(localPath);
      const relative2 = path.relative(
        process.platform === "win32" ? root.toLowerCase() : root,
        process.platform === "win32" ? candidate.toLowerCase() : candidate
      );
      return relative2 === "" || relative2 !== ".." && !relative2.startsWith(`..${path.sep}`) && !path.isAbsolute(relative2);
    });
  });
}
function projectName(session) {
  if (session.project?.displayName) return safeText(session.project.displayName, 100);
  const directory = session.workingDirectories?.[0];
  if (!directory) return void 0;
  try {
    return safeText(path.basename((0, import_node_url.fileURLToPath)(directory)), 100);
  } catch {
    return void 0;
  }
}
function isChatState(value) {
  return typeof value === "object" && value !== null && "turns" in value && Array.isArray(value.turns) && "resource" in value && typeof value.resource === "string" && "status" in value && typeof value.status === "number";
}
function isSessionState(value) {
  return typeof value === "object" && value !== null && "chats" in value && Array.isArray(value.chats);
}
function chatActivity(chat) {
  const activity = safeText(chat.activity);
  if (activity) return activity;
  const parts = chat.activeTurn?.responseParts ?? [];
  for (let index = parts.length - 1; index >= 0; index--) {
    const part = parts[index];
    if (part.kind === ResponsePartKind.ToolCall && [
      ToolCallStatus.Streaming,
      ToolCallStatus.PendingConfirmation,
      ToolCallStatus.Running,
      ToolCallStatus.AuthRequired,
      ToolCallStatus.PendingResultConfirmation
    ].includes(part.toolCall.status)) {
      return safeText(part.toolCall.intention) ?? safeText(part.toolCall.displayName);
    }
  }
  return void 0;
}
async function chatSnapshot(client, uri) {
  const { result } = await client.subscribe(uri, { view: { turns: 0 } });
  try {
    if (!result.snapshot || !isChatState(result.snapshot.state)) {
      throw new Error("Agent host did not return a chat snapshot.");
    }
    return result.snapshot.state;
  } finally {
    await client.unsubscribe(uri);
  }
}
async function sessionSnapshot(client, uri) {
  const { result } = await client.subscribe(uri);
  try {
    if (!result.snapshot || !isSessionState(result.snapshot.state)) {
      throw new Error("Agent host did not return a session snapshot.");
    }
    return result.snapshot.state;
  } finally {
    await client.unsubscribe(uri);
  }
}
async function readHost(endpoint, workspaces, all) {
  const client = await connect(endpoint);
  const warnings = [];
  const deadline = import_node_perf_hooks.performance.now() + HOST_READ_BUDGET_MS;
  try {
    const sessions = [];
    let cursor;
    let pages = 0;
    let catalogTruncated = false;
    do {
      const result = await client.request("listSessions", { channel: "ahp-root://", limit: 100, cursor });
      const remaining = MAX_CATALOG_ENTRIES - sessions.length;
      sessions.push(...result.items.slice(0, remaining));
      if (result.items.length > remaining) catalogTruncated = true;
      cursor = result.nextCursor;
      pages++;
    } while (cursor && pages < MAX_CATALOG_PAGES && sessions.length < MAX_CATALOG_ENTRIES && import_node_perf_hooks.performance.now() < deadline);
    if (cursor || catalogTruncated) warnings.push(
      pages >= MAX_CATALOG_PAGES || sessions.length >= MAX_CATALOG_ENTRIES || catalogTruncated ? "The agent host session catalog reached its page or entry limit; additional sessions were not loaded." : "The agent host session catalog was only partially loaded before the time limit."
    );
    const availableWorkspaces = /* @__PURE__ */ new Map();
    const unarchived = sessions.filter((session) => !(session.status & SessionStatus.IsArchived));
    for (const session of unarchived) {
      for (const directory of session.workingDirectories ?? []) {
        let localPath;
        try {
          localPath = (0, import_node_url.fileURLToPath)(directory);
        } catch {
          continue;
        }
        const workspace2 = studioWorkspace(localPath);
        availableWorkspaces.set(workspace2.id, workspace2);
      }
    }
    const visible = unarchived.filter((session) => all || matchesWorkspace(session, workspaces));
    visible.sort((a, b) => {
      const rank = (status) => status === "input" ? 0 : status === "running" ? 1 : status === "error" ? 2 : 3;
      return rank(statusFromBits(a.status)) - rank(statusFromBits(b.status)) || b.modifiedAt.localeCompare(a.modifiedAt);
    });
    if (visible.length > MAX_SESSIONS) warnings.push(`Showing the first ${MAX_SESSIONS} sessions from one agent host.`);
    const agents = [];
    let chatCount = 0;
    let incomplete = false;
    const selected = visible.slice(0, MAX_SESSIONS);
    const sessionReads = [];
    const startSessionRead = (index) => {
      if (index >= selected.length) return;
      if (import_node_perf_hooks.performance.now() >= deadline) {
        incomplete = true;
        sessionReads[index] = Promise.resolve(void 0);
        return;
      }
      sessionReads[index] = sessionSnapshot(client, selected[index].resource).catch(() => {
        incomplete = true;
        return void 0;
      });
    };
    for (let index = 0; index < MAX_SESSION_READS && index < selected.length; index++) startSessionRead(index);
    for (const [index, session] of selected.entries()) {
      const fullSession = await sessionReads[index];
      startSessionRead(index + MAX_SESSION_READS);
      const id = `${endpoint.instanceId}:${session.resource}`;
      const root = {
        id,
        sessionResource: session.resource,
        title: safeText(session.title) ?? "Untitled session",
        kind: "session",
        status: statusFromBits(session.status),
        activity: safeText(session.activity),
        project: projectName(session),
        provider: safeText(session.provider, 80) ?? "Unknown provider",
        modifiedAt: session.modifiedAt
      };
      agents.push(root);
      const cache = /* @__PURE__ */ new Map();
      const requested = /* @__PURE__ */ new Set();
      const readChat = async (uri) => {
        if (cache.has(uri)) return cache.get(uri);
        if (requested.has(uri)) return void 0;
        if (chatCount >= MAX_CHATS || import_node_perf_hooks.performance.now() >= deadline) {
          incomplete = true;
          return void 0;
        }
        requested.add(uri);
        chatCount++;
        try {
          const chat = await chatSnapshot(client, uri);
          cache.set(uri, chat);
          return chat;
        } catch {
          incomplete = true;
          return void 0;
        }
      };
      const summaries = fullSession?.chats ?? session.chats ?? [];
      const defaultChat = fullSession?.defaultChat ?? session.defaultChat;
      const primary = summaries.find((chat) => chat.resource === defaultChat) ?? summaries[0];
      const ordered = [...summaries].sort((a, b) => Number(b.resource === primary?.resource) - Number(a.resource === primary?.resource));
      const summariesByUri = new Map(summaries.map((summary) => [summary.resource, summary]));
      const children = /* @__PURE__ */ new Map();
      const visited = /* @__PURE__ */ new Set();
      const readBackground = async (chat, parentUri, ancestors) => {
        if (visited.has(chat.resource)) return;
        visited.add(chat.resource);
        const path2 = new Set(ancestors);
        path2.add(chat.resource);
        for (const work of chat.backgroundWork ?? []) {
          if (work.kind !== BackgroundWorkKind.Subagent) continue;
          if (path2.has(work.chat) || work.chat === primary?.resource) {
            incomplete = true;
            continue;
          }
          if (summaries.some((item) => item.resource === work.chat && item.interactivity === "hidden")) continue;
          if ((chatCount >= MAX_CHATS || import_node_perf_hooks.performance.now() >= deadline) && !cache.has(work.chat)) {
            incomplete = true;
            break;
          }
          const child = await readChat(work.chat);
          if (child?.interactivity === "hidden") continue;
          const existing = children.get(work.chat);
          if (!existing) {
            children.set(work.chat, {
              name: safeText(work.label) ?? "Subagent",
              chat: child,
              summary: summariesByUri.get(work.chat),
              parentUri,
              inferred: false
            });
          } else if (existing.inferred) {
            existing.parentUri = parentUri;
            existing.inferred = false;
          }
          if (child) await readBackground(child, work.chat, path2);
        }
      };
      for (const summary of ordered) {
        if (summary.interactivity === "hidden") continue;
        if ((chatCount >= MAX_CHATS || import_node_perf_hooks.performance.now() >= deadline) && !cache.has(summary.resource)) {
          incomplete = true;
          break;
        }
        const chat = await readChat(summary.resource);
        const origin = chat?.origin ?? summary.origin;
        const status = statusFromBits(chat?.status ?? summary.status);
        const interactivity = chat?.interactivity ?? summary.interactivity;
        if (summary.resource !== primary?.resource && origin?.kind === "tool" && interactivity !== "hidden" && (status === "running" || status === "input")) {
          if (!children.has(summary.resource)) {
            children.set(summary.resource, {
              name: safeText(chat?.title) ?? safeText(summary.title) ?? "Subagent",
              chat,
              summary,
              parentUri: origin.chat,
              inferred: true
            });
          }
        }
        if (!chat) continue;
        if (!root.activity && (summary.resource === primary?.resource || status === "running")) {
          root.activity = chatActivity(chat);
        }
        await readBackground(chat, children.has(chat.resource) ? chat.resource : void 0, /* @__PURE__ */ new Set());
      }
      for (const [uri, child] of children) {
        const parentSummary = child.parentUri ? summariesByUri.get(child.parentUri) : void 0;
        const parentChat = child.parentUri ? cache.get(child.parentUri) : void 0;
        const parentOrigin = parentChat?.origin ?? parentSummary?.origin;
        const sessionParent = !child.parentUri || child.parentUri === primary?.resource || parentSummary && parentSummary.interactivity !== "hidden" && parentChat?.interactivity !== "hidden" && parentOrigin !== void 0 && parentOrigin.kind !== "tool";
        const parentId = sessionParent ? id : child.parentUri && children.has(child.parentUri) ? `${id}:${child.parentUri}` : void 0;
        agents.push({
          id: `${id}:${uri}`,
          sessionResource: session.resource,
          title: child.name,
          kind: "subagent",
          status: statusFromBits(child.chat?.status ?? child.summary?.status),
          activity: child.chat ? chatActivity(child.chat) : void 0,
          project: root.project,
          provider: root.provider,
          modifiedAt: child.chat?.modifiedAt ?? session.modifiedAt,
          parentId
        });
      }
    }
    if (incomplete) warnings.push("Some chat details or subagents could not be loaded; session status may be incomplete.");
    return { agents, workspaces: [...availableWorkspaces.values()], warnings };
  } finally {
    await client.shutdown();
  }
}
async function collectStudioSnapshot(cli, workspaces, all) {
  const discovery = await discover(cli);
  const results = await Promise.allSettled(discovery.endpoints.map((endpoint) => readHost(endpoint, workspaces, all)));
  const agents = [];
  const availableWorkspaces = /* @__PURE__ */ new Map();
  const warnings = [];
  if (discovery.invalid) warnings.push(`${discovery.invalid} unsupported or non-local agent host endpoint(s) were skipped.`);
  for (const result of results) {
    if (result.status === "fulfilled") {
      agents.push(...result.value.agents);
      for (const workspace2 of result.value.workspaces) availableWorkspaces.set(workspace2.id, workspace2);
      warnings.push(...result.value.warnings);
    } else {
      warnings.push("A local agent host could not be read. Its sessions are not shown.");
    }
  }
  return {
    agents,
    workspaces: [...availableWorkspaces.values()].sort((a, b) => a.name.localeCompare(b.name) || a.directory.localeCompare(b.directory)),
    warnings,
    hostCount: discovery.endpoints.length,
    refreshedAt: (/* @__PURE__ */ new Date()).toISOString(),
    scope: all || !workspaces.length ? "all" : "workspace"
  };
}

// src/extension.ts
var REFRESH_INTERVAL_MS = 5e3;
function activate(context) {
  const output = vscode.window.createOutputChannel("Agent Studio");
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 90);
  status.text = "$(pulse) Agent Studio";
  status.tooltip = "Open the read-only Agent Studio";
  status.command = "agentStudio.open";
  status.show();
  let panel;
  const open = vscode.commands.registerCommand("agentStudio.open", () => {
    if (panel) {
      panel.reveal(vscode.ViewColumn.Active);
      return;
    }
    const currentPanel = vscode.window.createWebviewPanel(
      "agentStudio",
      "Agent Studio",
      vscode.ViewColumn.Active,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, "media")]
      }
    );
    panel = currentPanel;
    currentPanel.webview.html = getWebviewHtml(currentPanel.webview, context.extensionUri);
    let disposed = false;
    let paused = false;
    let started = false;
    let inFlight = false;
    let pending = false;
    let revision = 0;
    let selectedScope = workspaceFolders().length ? "current" : "all";
    let discoveredWorkspaces = [];
    let knownWorkspaces = /* @__PURE__ */ new Map();
    let knownSessions = /* @__PURE__ */ new Set();
    const post = (message) => {
      if (!disposed) {
        void currentPanel.webview.postMessage(message);
      }
    };
    const postScope = () => {
      const selectedWorkspace = knownWorkspaces.get(selectedScope);
      const available = [...discoveredWorkspaces, ...workspaceFolders().map(studioWorkspace)];
      if (selectedWorkspace) available.push(selectedWorkspace);
      knownWorkspaces = new Map(available.map((workspace2) => [workspace2.id, workspace2]));
      const workspaces = [...knownWorkspaces.values()].sort((a, b) => a.name.localeCompare(b.name) || a.directory.localeCompare(b.directory));
      const names = /* @__PURE__ */ new Map();
      for (const workspace2 of workspaces) names.set(workspace2.name, (names.get(workspace2.name) ?? 0) + 1);
      post({
        type: "scope",
        selected: selectedScope,
        options: [
          { id: "current", label: "This workspace", disabled: workspaceFolders().length === 0 },
          { id: "all", label: "All workspaces" },
          ...workspaces.map((workspace2) => ({
            id: workspace2.id,
            label: (names.get(workspace2.name) ?? 0) > 1 ? workspace2.directory : workspace2.name
          }))
        ]
      });
    };
    const refresh = async () => {
      if (disposed || paused) {
        return;
      }
      if (inFlight) {
        pending = true;
        return;
      }
      inFlight = true;
      const currentRevision = revision;
      try {
        const cli = resolveAgentCli(vscode.env.appRoot, process.execPath);
        let folders = selectedScope === "all" ? [] : workspaceFolders();
        if (selectedScope !== "current" && selectedScope !== "all") {
          const workspace2 = knownWorkspaces.get(selectedScope);
          if (!workspace2) {
            output.appendLine("The selected workspace is no longer available.");
            post({ type: "error", message: "The selected workspace is no longer available. Choose another workspace or refresh." });
            return;
          }
          folders = [workspace2.directory];
        }
        const { workspaces, ...snapshot } = await collectStudioSnapshot(
          cli,
          folders,
          selectedScope === "all"
        );
        if (!disposed && !paused && currentRevision === revision) {
          discoveredWorkspaces = workspaces;
          postScope();
          knownSessions = new Set(snapshot.agents.map((agent) => agent.sessionResource));
          post({ type: "snapshot", snapshot });
        }
      } catch {
        if (!disposed && !paused && currentRevision === revision) {
          knownSessions.clear();
          output.appendLine("Could not read local Agent Host sessions. Check that VS Code Agent Host is available.");
          post({
            type: "error",
            message: "Could not read the local Agent Host. Make sure VS Code is up to date and its agent host is available."
          });
        }
      } finally {
        inFlight = false;
        if (pending && !disposed && !paused) {
          pending = false;
          void refresh();
        }
      }
    };
    const timer = setInterval(() => {
      if (started && currentPanel.visible && !inFlight) {
        void refresh();
      }
    }, REFRESH_INTERVAL_MS);
    const messages = currentPanel.webview.onDidReceiveMessage((message) => {
      if (!message || typeof message !== "object" || !("type" in message)) {
        return;
      }
      const data = message;
      switch (data.type) {
        case "ready":
          started = true;
          postScope();
          post({ type: "paused", paused });
          void refresh();
          break;
        case "refresh":
          if (!paused) {
            void refresh();
          }
          break;
        case "pause":
          if (typeof data.paused === "boolean") {
            paused = data.paused;
            revision++;
            pending = false;
            post({ type: "paused", paused });
            if (!paused) {
              void refresh();
            }
          }
          break;
        case "scope":
          if (typeof data.scope !== "string") break;
          if (data.scope === "current" && workspaceFolders().length === 0 || data.scope !== "current" && data.scope !== "all" && !knownWorkspaces.has(data.scope)) {
            void vscode.window.showWarningMessage("This workspace is no longer available. Refresh Agent Studio.");
            postScope();
            break;
          }
          if (data.scope === selectedScope) break;
          selectedScope = data.scope;
          revision++;
          knownSessions.clear();
          postScope();
          if (!paused) {
            void refresh();
          }
          break;
        case "openAgents":
          void vscode.commands.executeCommand("workbench.action.openAgentsWindow").then(
            void 0,
            () => void vscode.window.showErrorMessage("Could not open the VS Code Agents window.")
          );
          break;
        case "openSession":
          if (typeof data.sessionResource === "string" && knownSessions.has(data.sessionResource)) {
            let resource;
            try {
              resource = vscode.Uri.parse(data.sessionResource, true);
            } catch {
              void vscode.window.showWarningMessage("This session has an invalid address. Open the Agents window instead.");
              break;
            }
            if (!resource.scheme || !resource.path || resource.path === "/") {
              void vscode.window.showWarningMessage("This session has an invalid address. Open the Agents window instead.");
              break;
            }
            const query = resource.authority || resource.query || resource.fragment ? `session=${encodeURIComponent(resource.toString())}` : "";
            const link = vscode.Uri.from({
              scheme: "agent-host-session",
              authority: resource.scheme,
              path: resource.path,
              query
            });
            void vscode.commands.executeCommand("vscode.open", link).then(
              void 0,
              () => void vscode.window.showErrorMessage("Could not open this session. Open the Agents window instead.")
            );
          } else {
            void vscode.window.showWarningMessage("This session is no longer available. Refresh Agent Studio.");
          }
          break;
      }
    });
    const visibility = currentPanel.onDidChangeViewState(() => {
      if (started && currentPanel.visible && !paused) {
        void refresh();
      }
    });
    const workspaceChange = vscode.workspace.onDidChangeWorkspaceFolders(() => {
      const hasWorkspace = workspaceFolders().length > 0;
      if (!hasWorkspace && selectedScope === "current") selectedScope = "all";
      revision++;
      knownSessions.clear();
      postScope();
      if (started && !paused) {
        void refresh();
      }
    });
    currentPanel.onDidDispose(() => {
      disposed = true;
      revision++;
      clearInterval(timer);
      messages.dispose();
      visibility.dispose();
      workspaceChange.dispose();
      if (panel === currentPanel) {
        panel = void 0;
      }
    });
  });
  context.subscriptions.push(open, output, status, { dispose: () => panel?.dispose() });
}
function workspaceFolders() {
  return (vscode.workspace.workspaceFolders ?? []).filter((folder) => folder.uri.scheme === "file").map((folder) => folder.uri.fsPath);
}
function getWebviewHtml(webview, extensionUri) {
  const asset = (name) => webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, "media", name)
  ).toString();
  const nonce = getNonce();
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource}; style-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
  <link rel="stylesheet" href="${asset("studio.css")}">
  <title>Agent Studio</title>
</head>
<body data-fox-frames="${asset("fox/webp")}" data-rabbit-frames="${asset("rabbit/webp")}" data-panda-frames="${asset("panda/webp")}" data-penguin-frames="${asset("penguin/webp")}" data-gorilla-frames="${asset("gorilla/webp")}" data-desk="${asset("desk.svg")}">
  <main class="app">
    <header class="topbar">
      <div class="brand">
        <span class="brand-mark" aria-hidden="true"><span></span><span></span><span></span><span></span></span>
        <div><h1>Agent Studio</h1><p>YOUR AGENTS, VISUALIZED</p></div>
      </div>
      <div class="header-divider"></div>
      <div class="connection" id="connection"><span class="live-dot"></span><span id="connection-label">Connecting</span></div>
      <p class="header-description">A live view of your existing agents</p>
      <div class="header-actions">
        <select id="scope" class="button workspace-select" aria-label="Workspace" title="Choose a workspace to view">
          <option value="current">This workspace</option>
          <option value="all">All workspaces</option>
        </select>
        <button id="pause" class="button icon-button" title="Pause visual updates (does not pause agents)" aria-label="Pause visual updates">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4v12M13 4v12"/></svg>
        </button>
        <button id="refresh" class="button subtle" title="Refresh now">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16.5 9A6.5 6.5 0 0 0 5 5.5L3.5 7M3.5 3.5V7H7M3.5 11A6.5 6.5 0 0 0 15 14.5l1.5-1.5M16.5 16.5V13H13"/></svg><span>Refresh</span>
        </button>
        <button id="open-agents" class="button primary" aria-label="Open Agents window" title="Open the VS Code Agents window">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4.5h8A2 2 0 0 1 16 6.5v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM7 8h6M7 11h4"/></svg><span>Open Agents</span>
        </button>
      </div>
    </header>

    <section class="viewport" id="viewport" aria-label="Agent studio canvas">
      <div class="canvas-grid" aria-hidden="true"></div>
      <div class="canvas-caption"><span class="caption-dot"></span> AGENT WORKSPACE <span class="caption-separator">/</span> <span id="scope-caption">THIS WORKSPACE</span></div>
      <div class="world" id="world">
        <svg id="office-floor" class="office-floor" aria-hidden="true">
          <defs>
            <linearGradient id="office-fill" x1="0" x2="1" y2="1"><stop stop-color="#faf1e9"/><stop offset="1" stop-color="#e7d8d1"/></linearGradient>
            <linearGradient id="office-side" x1="0" x2="0" y2="1"><stop stop-color="#a8c0dc"/><stop offset="1" stop-color="#718cad"/></linearGradient>
            <pattern id="office-grid" width="70" height="70" patternUnits="userSpaceOnUse" patternTransform="rotate(-30) skewX(30)"><path d="M70 0H0V70" fill="none" stroke="#bfa9a7" stroke-width="1.5" opacity=".38"/></pattern>
          </defs>
          <path id="office-shadow" class="office-shadow"></path>
          <path id="office-edge" fill="url(#office-side)" stroke="#718cad" stroke-width="3"></path>
          <path id="office-surface" fill="url(#office-fill)" stroke="#b2c9e2" stroke-width="6" stroke-linejoin="round"></path>
          <path id="office-tiles" fill="url(#office-grid)"></path>
          <g id="office-board" stroke-linejoin="round">
            <path d="M12 78 7 105M78 78l6 27" stroke="#8ca2ba" stroke-width="5" stroke-linecap="round"/>
            <rect x="1" y="3" width="88" height="79" rx="6" fill="#8098b1" stroke="#617c99" stroke-width="2"/>
            <rect x="5" width="80" height="74" rx="4" fill="#f7fbff" stroke="#cfdae8" stroke-width="2"/>
            <circle cx="16" cy="12" r="3" fill="#f5ba7b"/><circle cx="26" cy="12" r="3" fill="#80cbb8"/><circle cx="36" cy="12" r="3" fill="#a99de7"/>
            <path d="M20 40h16m17 0h13M43 48v12" stroke="#bdcbdc" stroke-width="2" stroke-dasharray="3 3"/>
            <rect x="11" y="30" width="24" height="18" rx="4" fill="#e1dcfb" stroke="#b7a9e7"/>
            <rect x="53" y="30" width="22" height="18" rx="4" fill="#d5f1e9" stroke="#9acfc0"/>
            <rect x="32" y="55" width="23" height="13" rx="3" fill="#ffead5" stroke="#e8c29e"/>
          </g>
          <g id="office-plant">
            <ellipse cx="31" cy="70" rx="27" ry="7" fill="#435671" opacity=".18"/>
            <path d="M19 48c-8-12-5-23 2-29 5 10 7 19 6 29m0 0C24 32 30 18 41 13c1 15-3 27-12 37m2 0c7-12 15-16 24-13-2 9-10 15-22 16" fill="#80bba1" stroke="#659c83" stroke-width="2"/>
            <path d="M17 49h32l-5 20q-11 6-22 0Z" fill="#e8b8a4" stroke="#c89180" stroke-width="2"/>
          </g>
        </svg>
        <svg id="office-links" class="office-links" aria-hidden="true"></svg>
        <div id="workstations" class="workstations"></div>
      </div>

      <div id="notice" class="notice" role="status" hidden></div>
      <div id="empty" class="empty-card" hidden>
        <div class="empty-symbol" aria-hidden="true">\xE2\u0153\xA6</div>
        <h2 id="empty-title">No existing sessions yet</h2>
        <p id="empty-description">Agent Studio watches the agents already running in VS Code. Open Agents to get started.</p>
        <button id="empty-open" class="button primary">Open Agents</button>
      </div>

      <div class="details-dock">
        <button id="details-toggle" class="details-toggle" aria-expanded="false" aria-controls="details-panel">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 5h12M4 10h12M4 15h12M7 3v14"/></svg> Details <span id="details-count">0</span>
        </button>
        <aside id="details-panel" class="details-panel" aria-label="Agent details" hidden>
          <div class="details-header"><div><h2>Agent details</h2><p id="details-subtitle">Existing local sessions</p></div><button id="details-close" class="close-button" aria-label="Close details">\xC3\u2014</button></div>
          <div id="agent-list" class="agent-list"></div>
          <div id="selected-details" class="selected-details" hidden>
            <div class="detail-heading">SELECTED AGENT</div>
            <h3 id="selected-title"></h3>
            <div id="selected-kind" class="detail-meta"></div>
            <div class="detail-heading">CURRENT ACTIVITY</div>
            <p id="selected-activity"></p>
            <div id="selected-team" class="selected-team" hidden>
              <div class="detail-heading">RELATED AGENTS</div>
              <div id="team-list" class="team-list"></div>
            </div>
            <button id="open-session" class="button detail-open">Open existing session <span aria-hidden="true">\xE2\u2020\u2014</span></button>
          </div>
          <p id="details-empty" class="details-empty">No sessions to show in this scope.</p>
          <p class="details-footnote">All character actions and speech are illustrative. Lines show parent/subagent relationships, not conversations.</p>
          <p class="details-footnote">Developed by Angadi Kishore Kumar</p>
        </aside>
      </div>

      <div class="map-card" aria-label="Studio overview">
        <div class="map-title">STUDIO MAP <span>OVERVIEW</span></div>
        <svg id="minimap" viewBox="0 0 525 415" aria-label="Mini map">
          <path id="map-island" class="map-island"></path>
          <g id="map-markers"></g><rect id="map-view" class="map-view" x="0" y="0" width="525" height="415"></rect>
        </svg>
        <div class="map-footer"><span><i></i> Agents</span><span>LIVE VIEW</span></div>
      </div>

      <div class="bottom-bar">
        <div class="legend-area">
          <div class="illustration-note">Actions &amp; speech are illustrative <span>\xC2\xB7</span> Lines link parent &amp; subagent</div>
          <div class="legend"><span class="legend-title">AGENT STATUS</span><span><i class="legend-dot running"></i> Working</span><span><i class="legend-dot waiting"></i> Needs input</span><span><i class="legend-dot idle"></i> Idle</span><span><i class="legend-dot error"></i> Error</span><span><i class="legend-dot unknown"></i> Unknown</span></div>
        </div>
        <div class="canvas-hint">Drag to pan <span>\xE2\u20AC\xA2</span> Scroll to zoom</div>
      </div>
      <div class="zoom-controls" aria-label="Zoom controls"><button id="zoom-out" title="Zoom out" aria-label="Zoom out">\xE2\u02C6\u2019</button><span id="zoom-label">100%</span><button id="zoom-in" title="Zoom in" aria-label="Zoom in">+</button><button id="zoom-fit" title="Fit studio" aria-label="Fit studio">\xE2\u0152\u2014</button></div>
    </section>
  </main>
  <script nonce="${nonce}" id="sprite-manifests" type="application/json">${JSON.stringify({ fox: manifest_default, rabbit: manifest_default5, panda: manifest_default3, penguin: manifest_default4, gorilla: manifest_default2 }).replace(/</g, "\\u003c")}</script>
  <script nonce="${nonce}" src="${asset("officeLayout.js")}"></script>
  <script nonce="${nonce}" src="${asset("spriteAnimation.js")}"></script>
  <script nonce="${nonce}" src="${asset("studio.js")}"></script>
</body>
</html>`;
}
function getNonce() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let nonce = "";
  for (let i = 0; i < 32; i++) {
    nonce += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return nonce;
}
function deactivate() {
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  activate,
  deactivate
});
//# sourceMappingURL=extension.js.map
