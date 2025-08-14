# sheets/admin.py
from django.contrib import admin
from .models import Sheet, SheetVersion, Setlist, SetlistItem, CommonNote, PersonalNote, Collection, CollectionItem

@admin.register(Sheet)
class SheetAdmin(admin.ModelAdmin):
    list_display = ('title', 'artist', 'composer', 'upload_date', 'original_song')
    search_fields = ('title', 'artist', 'composer')
    list_filter = ('upload_date', 'original_song')  # Thêm vào bộ lọc

@admin.register(SheetVersion)
class SheetVersionAdmin(admin.ModelAdmin):
    list_display = ('original_sheet', 'owner', 'version_name', 'transpose_steps')
    search_fields = ('original_sheet__title', 'owner__username')
    list_filter = ('owner', 'transpose_steps')
    raw_id_fields = ('original_sheet', 'owner')

@admin.register(Setlist)
class SetlistAdmin(admin.ModelAdmin):
    list_display = ('name', 'created_by', 'creation_date', 'last_modified')
    search_fields = ('name', 'description')
    list_filter = ('created_by', 'creation_date')
    raw_id_fields = ('created_by',)

@admin.register(SetlistItem)
class SetlistItemAdmin(admin.ModelAdmin):
    list_display = ('setlist', 'sheet_version', 'order')
    list_filter = ('setlist', 'sheet_version__original_sheet__title')
    raw_id_fields = ('setlist', 'sheet_version')

@admin.register(CommonNote)
class CommonNoteAdmin(admin.ModelAdmin):
    list_display = ('setlist_item', 'last_modified_by', 'last_modified_date')
    search_fields = ('content',)
    raw_id_fields = ('setlist_item', 'last_modified_by')

@admin.register(PersonalNote)
class PersonalNoteAdmin(admin.ModelAdmin):
    list_display = ('sheet_version', 'last_modified_date')
    search_fields = ('content',)
    raw_id_fields = ('sheet_version',)

@admin.register(Collection)
class CollectionAdmin(admin.ModelAdmin):
    list_display = ('name',)
    search_fields = ('name',)

@admin.register(CollectionItem)
class CollectionItemAdmin(admin.ModelAdmin):
    list_display = ('collection', 'sheet', 'number')
    list_filter = ('collection',)
    raw_id_fields = ('collection', 'sheet')
