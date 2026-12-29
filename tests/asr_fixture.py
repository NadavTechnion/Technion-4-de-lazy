"""A stand-in for the Hebrew speech model, for tests/e2e_hebrew_captions.py.

It has the real model's file names, inputs, outputs and special tokens, but weighs a few hundred KB and always "hears"
the same scripted lines, whatever the audio is. So the test covers everything around the model (loading inside the
extension, WebGPU, decoding, timing, captions) without a 565 MB download.
"""
import json
import numpy as np
import onnx
from onnx import TensorProto as T, helper as h, numpy_helper as nh

VOCAB, HEADS, DIM, MELS = 51866, 2, 8, 128
EOT, SOT, HE, TRANSCRIBE, PREV, NOTS = 50257, 50258, 50279, 50360, 50362, 50364
ts = lambda sec: NOTS + 1 + round(sec / 0.02)
WORDS = {300: "שלום", 301: "\u0120לכולם", 302: "\u0120היום", 303: "\u0120אקטיברל", 304: "\u0120נמשיך", 305: "\u0120We'll", 306: "\u0120see,"}
# Two lines, then a third that touches the window's edge (so it must be redone by the next window).
SCRIPT = [TRANSCRIBE, ts(0), 300, 301, ts(8), ts(8.02), 302, 303, ts(20), ts(20.02), 304, ts(29), EOT]


def byte_level(text):
    """GPT-2's printable stand-ins for raw bytes, as tokenizer.json stores them."""
    keep = [*range(33, 127), *range(161, 173), *range(174, 256)]
    table, extra = {b: chr(b) for b in keep}, 0
    for b in range(256):
        if b not in table:
            table[b] = chr(256 + extra)
            extra += 1
    return "".join(table[b] for b in text.replace("\u0120", " ").encode()), table


def encoder():
    # Really runs on the input (a MatMul over the whole window), so the GPU path is exercised.
    return h.make_graph(
        [
            h.make_node("Transpose", ["input_features"], ["mel_t"], perm=[0, 2, 1]),
            h.make_node("MatMul", ["mel_t", "w"], ["proj"]),
            h.make_node("Slice", ["proj", "zero", "end", "axis", "two"], ["last_hidden_state"]),
        ],
        "encoder",
        [h.make_tensor_value_info("input_features", T.FLOAT, ["b", MELS, 3000])],
        [h.make_tensor_value_info("last_hidden_state", T.FLOAT, ["b", 1500, DIM * HEADS])],
        [
            nh.from_array(np.full((MELS, DIM * HEADS), 0.01, np.float32), "w"),
            *(nh.from_array(np.array([v], np.int64), n) for n, v in [("zero", 0), ("end", 3000), ("axis", 1), ("two", 2)]),
        ],
    )


def decoder(stuck):
    following = np.full(VOCAB, EOT, np.int64)
    for a, b in zip(SCRIPT, SCRIPT[1:]):
        following[a] = b
    if stuck:  # "... We'll see, We'll see, We'll see," until someone stops it
        following[ts(8.02)], following[305], following[306] = 305, 306, 305
    past = lambda side, k: f"past_key_values.0.{side}.{k}"
    cache = [(s, k) for s in ("decoder", "encoder") for k in ("key", "value")]
    nodes = [
        h.make_node("Gather", ["following", "input_ids"], ["next"]),
        h.make_node("OneHot", ["next", "depth", "off_on"], ["scores"], axis=-1),
        # Tie the scores to the encoder's output (times zero), like a real decoder.
        h.make_node("ReduceMean", ["encoder_hidden_states"], ["mean"], keepdims=0),
        h.make_node("Mul", ["mean", "nil"], ["nothing"]),
        h.make_node("Add", ["scores", "nothing"], ["logits"]),
        h.make_node("Shape", ["input_ids"], ["shape"]),
        h.make_node("Split", ["shape", "ones2"], ["batch", "length"], axis=0),
        h.make_node("Concat", ["batch", "heads", "length", "dim"], ["grow"], axis=0),
        h.make_node("ConstantOfShape", ["grow"], ["fresh"], value=h.make_tensor("v", T.FLOAT, [1], [0.0])),
    ]
    for side, k in cache:
        nodes.append(
            h.make_node("Concat", [past(side, k), "fresh"], [f"present.0.{side}.{k}"], axis=2)
            if side == "decoder"
            else h.make_node("Identity", [past(side, k)], [f"present.0.{side}.{k}"])
        )
    shape = lambda n: ["b", HEADS, n, DIM]
    return h.make_graph(
        nodes,
        "decoder",
        [
            h.make_tensor_value_info("input_ids", T.INT64, ["b", "s"]),
            h.make_tensor_value_info("encoder_hidden_states", T.FLOAT, ["b", "e", DIM * HEADS]),
            *(h.make_tensor_value_info(past(s, k), T.FLOAT, shape(f"p{s}")) for s, k in cache),
            h.make_tensor_value_info("use_cache_branch", T.BOOL, [1]),
        ],
        [
            h.make_tensor_value_info("logits", T.FLOAT, ["b", "s", VOCAB]),
            *(h.make_tensor_value_info(f"present.0.{s}.{k}", T.FLOAT, shape(f"n{s}")) for s, k in cache),
        ],
        [
            nh.from_array(following, "following"),
            nh.from_array(np.array(VOCAB, np.int64), "depth"),
            nh.from_array(np.array([0.0, 20.0], np.float32), "off_on"),
            nh.from_array(np.array(0.0, np.float32), "nil"),
            nh.from_array(np.array([1, 1], np.int64), "ones2"),
            nh.from_array(np.array([HEADS], np.int64), "heads"),
            nh.from_array(np.array([DIM], np.int64), "dim"),
        ],
    )


def model_bytes(graph):
    m = h.make_model(graph, opset_imports=[h.make_opsetid("", 17)], ir_version=9)
    onnx.checker.check_model(m)
    return m.SerializeToString()


def files(suffix, stuck=False):
    """{path in the model repository: bytes}. `suffix` is the dtype part of the model file names; a `stuck` model falls
    into a loop in every window, as the real one sometimes does."""
    _, table = byte_level("")
    vocab = {c: b for b, c in table.items()} | {byte_level(w)[0]: i for i, w in WORDS.items()}
    special = {EOT: "<|endoftext|>", SOT: "<|startoftranscript|>", HE: "<|he|>", TRANSCRIBE: "<|transcribe|>",
               PREV: "<|startofprev|>", NOTS: "<|notimestamps|>"}
    special |= {NOTS + 1 + i: f"<|{i * 0.02:.2f}|>" for i in range(1501)}
    tokenizer = {
        "version": "1.0", "truncation": None, "padding": None, "normalizer": None, "post_processor": None,
        "added_tokens": [{"id": i, "content": s, "single_word": False, "lstrip": False, "rstrip": False,
                          "normalized": False, "special": i <= NOTS} for i, s in sorted(special.items())],
        "pre_tokenizer": {"type": "ByteLevel", "add_prefix_space": False, "trim_offsets": True, "use_regex": True},
        "decoder": {"type": "ByteLevel", "add_prefix_space": True, "trim_offsets": True, "use_regex": True},
        "model": {"type": "BPE", "dropout": None, "unk_token": None, "continuing_subword_prefix": "",
                  "end_of_word_suffix": "", "fuse_unk": False, "byte_fallback": False, "vocab": vocab, "merges": []},
    }
    width = DIM * HEADS
    config = {
        "architectures": ["WhisperForConditionalGeneration"], "model_type": "whisper", "is_encoder_decoder": True,
        "vocab_size": VOCAB, "num_mel_bins": MELS, "d_model": width, "max_source_positions": 1500,
        "max_target_positions": 448, "encoder_layers": 1, "encoder_attention_heads": HEADS, "decoder_layers": 1,
        "decoder_attention_heads": HEADS, "num_hidden_layers": 1, "bos_token_id": EOT, "eos_token_id": EOT,
        "pad_token_id": EOT, "decoder_start_token_id": SOT,
    }
    generation = {
        "bos_token_id": EOT, "eos_token_id": EOT, "pad_token_id": EOT, "decoder_start_token_id": SOT,
        "is_multilingual": True, "lang_to_id": {"<|he|>": HE}, "task_to_id": {"transcribe": TRANSCRIBE},
        "no_timestamps_token_id": NOTS, "max_length": 448, "begin_suppress_tokens": [220, EOT], "max_initial_timestamp_index": 50,
    }
    features = {
        "feature_extractor_type": "WhisperFeatureExtractor", "processor_class": "WhisperProcessor", "feature_size": MELS,
        "chunk_length": 30, "hop_length": 160, "n_fft": 400, "n_samples": 480000, "nb_max_frames": 3000,
        "padding_side": "right", "padding_value": 0.0, "return_attention_mask": False, "sampling_rate": 16000,
    }
    return {
        "config.json": json.dumps(config).encode(),
        "generation_config.json": json.dumps(generation).encode(),
        "preprocessor_config.json": json.dumps(features).encode(),
        "tokenizer.json": json.dumps(tokenizer).encode(),
        "tokenizer_config.json": json.dumps({"tokenizer_class": "WhisperTokenizer", "model_max_length": 448}).encode(),
        f"onnx/encoder_model_{suffix}.onnx": model_bytes(encoder()),
        f"onnx/decoder_model_merged_{suffix}.onnx": model_bytes(decoder(stuck)),
    }
