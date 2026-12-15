#!/usr/bin/env python3
"""
FindIt evaluation entry point.

Runs the real OpenCLIP + Sentence-BERT models on the research dataset and
reports P@k, R@k and MRR with an ablation study. See evaluate_real.py.

    python evaluate.py
"""

from evaluate_real import main

if __name__ == "__main__":
    main()
