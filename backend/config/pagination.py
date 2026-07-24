from rest_framework.pagination import CursorPagination

class CreatedAtCursorPagination(CursorPagination):
    ordering = '-created_at'
    page_size = 20


class TimestampCursorPagination(CursorPagination):
    ordering = '-timestamp'
    page_size = 20
