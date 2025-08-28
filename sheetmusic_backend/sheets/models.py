# sheets/models.py
from django.db import models
from django.contrib.auth.models import User

class Sheet(models.Model):
    title = models.CharField(max_length=255, verbose_name="Tiêu đề bài hát")
    artist = models.CharField(max_length=255, blank=True, null=True, verbose_name="Nghệ sĩ/Tác giả")
    composer = models.CharField(max_length=255, blank=True, null=True, verbose_name="Người soạn nhạc")
    lyricist = models.CharField(max_length=255, blank=True, null=True, verbose_name="Người viết lời")
    music_xml_url = models.CharField(max_length=500, verbose_name="Đường dẫn MusicXML")
    upload_date = models.DateTimeField(auto_now_add=True, verbose_name="Ngày tải lên")

    # Trường mới: Tự liên kết đến bản gốc của bài hát
    original_song = models.ForeignKey(
        'self',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='versions',
        verbose_name="Phiên bản gốc của bài hát"
    )

    class Meta:
        verbose_name = "Sheet Nhạc Gốc"
        verbose_name_plural = "Sheet Nhạc Gốc"
        ordering = ['title']

    def __str__(self):
        return self.title

class SheetVersion(models.Model):
    original_sheet = models.ForeignKey(
        Sheet,
        on_delete=models.CASCADE,
        related_name='versions_of_sheet',
        verbose_name="Sheet Nhạc Gốc"
    )
    owner = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='sheet_versions',
        verbose_name="Chủ sở hữu"
    )
    version_name = models.CharField(max_length=255, blank=True, null=True, verbose_name="Tên phiên bản")
    transpose_steps = models.IntegerField(default=0, verbose_name="Số bước Transpose")

    class Meta:
        verbose_name = "Phiên bản Sheet"
        verbose_name_plural = "Các Phiên bản Sheet"
        unique_together = ('original_sheet', 'owner', 'transpose_steps')

    def __str__(self):
        return f"{self.original_sheet.title} - {self.owner.username}"

class Setlist(models.Model):
    name = models.CharField(max_length=255, verbose_name="Tên Setlist")
    description = models.TextField(blank=True, null=True, verbose_name="Mô tả")
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='created_setlists', verbose_name="Người tạo")
    creation_date = models.DateTimeField(auto_now_add=True, verbose_name="Ngày tạo")
    last_modified = models.DateTimeField(auto_now=True, verbose_name="Lần cuối chỉnh sửa")

    class Meta:
        verbose_name = "Setlist"
        verbose_name_plural = "Setlists"
        ordering = ['-creation_date']

    def __str__(self):
        return self.name

class SetlistItem(models.Model):
    setlist = models.ForeignKey(Setlist, on_delete=models.CASCADE, related_name='items', verbose_name="Setlist")
    sheet_version = models.ForeignKey(SheetVersion, on_delete=models.CASCADE, related_name='setlist_inclusions', verbose_name="Phiên bản Sheet")
    order = models.PositiveIntegerField(verbose_name="Thứ tự")

    class Meta:
        verbose_name = "Bài hát trong Setlist"
        verbose_name_plural = "Các bài hát trong Setlist"
        unique_together = ('setlist', 'order')
        ordering = ['order']

    def __str__(self):
        return f"{self.order}. {self.sheet_version.original_sheet.title}"

class SetlistAccess(models.Model):

    ACCESS_LEVELS = [
        ('view_only', 'Chỉ xem'),
        ('edit', 'Chỉnh sửa'),
    ]
    setlist = models.ForeignKey(
        Setlist,
        on_delete=models.CASCADE,
        related_name='access',
        verbose_name="Setlist"
    )
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='setlist_access',
        verbose_name="Người dùng"
    )
    access_level = models.CharField(
        max_length=10,
        choices=ACCESS_LEVELS,
        default='view_only',
        verbose_name="Quyền truy cập"
    )

    class Meta:
        verbose_name = "Quyền truy cập Setlist"
        verbose_name_plural = "Quyền truy cập Setlist"
        unique_together = ('setlist', 'user')

    def __str__(self):
        return f"{self.user.username} có quyền '{self.access_level}' trên setlist '{self.setlist.name}'"


class CommonNote(models.Model):
    setlist_item = models.OneToOneField(SetlistItem, on_delete=models.CASCADE, related_name='common_note', verbose_name="Bài hát trong Setlist")
    content = models.TextField(verbose_name="Nội dung ghi chú chung")
    last_modified_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, verbose_name="Chỉnh sửa bởi")
    last_modified_date = models.DateTimeField(auto_now=True, verbose_name="Lần cuối chỉnh sửa")

    class Meta:
        verbose_name = "Ghi chú Chung"
        verbose_name_plural = "Các Ghi chú Chung"

    def __str__(self):
        return f"Ghi chú cho {self.setlist_item.sheet_version.original_sheet.title}"

class PersonalNote(models.Model):
    sheet_version = models.OneToOneField(SheetVersion, on_delete=models.CASCADE, related_name='personal_note', verbose_name="Phiên bản Sheet")
    content = models.TextField(verbose_name="Nội dung ghi chú cá nhân")
    last_modified_date = models.DateTimeField(auto_now=True, verbose_name="Lần cuối chỉnh sửa")

    class Meta:
        verbose_name = "Ghi chú Cá nhân"
        verbose_name_plural = "Các Ghi chú Cá nhân"

    def __str__(self):
        return f"Ghi chú cá nhân cho {self.sheet_version.original_sheet.title}"

class Collection(models.Model):
    """
    Model đại diện cho một bộ sưu tập bài hát (ví dụ: Thánh ca, TVCHH).
    """
    name = models.CharField(max_length=255, unique=True, verbose_name="Tên Bộ Sưu Tập")

    def __str__(self):
        return self.name

class CollectionItem(models.Model):
    """
    Model liên kết một bài hát với một bộ sưu tập và lưu số thứ tự của nó.
    """
    collection = models.ForeignKey(
        Collection,
        on_delete=models.CASCADE,
        related_name='items',
        verbose_name="Bộ Sưu Tập"
    )
    sheet = models.ForeignKey(
        Sheet,
        on_delete=models.CASCADE,
        related_name='collections',
        verbose_name="Sheet Nhạc"
    )
    number = models.PositiveIntegerField(verbose_name="Số Thứ Tự")

    class Meta:
        unique_together = ('collection', 'number')
        ordering = ['number']

    def __str__(self):
        return f"{self.collection.name} - {self.number}: {self.sheet.title}"
