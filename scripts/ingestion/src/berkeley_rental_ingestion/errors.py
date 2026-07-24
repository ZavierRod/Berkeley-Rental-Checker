"""Classified retrieval failures used by retry and accounting logic."""


class AdapterFailure(Exception):
    code = "ADAPTER_FAILURE"
    retryable = False


class RetryableAdapterFailure(AdapterFailure):
    code = "TEMPORARY_RETRIEVAL_FAILURE"
    retryable = True


class PermanentAdapterFailure(AdapterFailure):
    code = "PERMANENT_RETRIEVAL_FAILURE"
    retryable = False
