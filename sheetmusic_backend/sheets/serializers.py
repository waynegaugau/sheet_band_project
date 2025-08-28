# sheets/serializers.py
from rest_framework import serializers
from .models import Sheet, SheetVersion, Setlist, SetlistItem, CommonNote, PersonalNote, Collection, CollectionItem, SetlistAccess
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from rest_framework.exceptions import ValidationError
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)

        # Thêm thông tin user vào payload
        token['username'] = user.username  # hoặc user.get_full_name()
        return token

# Serializer cho User (chỉ hiển thị username)
class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username')
# Serializer cho Collection
class CollectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Collection
        fields = ('id', 'name')

# Serializer cho CollectionItem
class CollectionItemSerializer(serializers.ModelSerializer):
    collection = CollectionSerializer(read_only=True)
    class Meta:
        model = CollectionItem
        fields = ('id', 'collection', 'number')

# Serializer cho Sheet nhạc gốc
class SheetSerializer(serializers.ModelSerializer):
    # Dùng Serializer này để hiển thị các phiên bản phối khác
    versions = serializers.SerializerMethodField()
    collections = CollectionItemSerializer(many=True, read_only=True)

    class Meta:
        model = Sheet
        fields = ('id', 'title', 'artist', 'composer', 'lyricist', 'music_xml_url', 'original_song', 'versions', 'collections')
        # Thêm 'original_song' vào fields

    def get_versions(self, obj):
        # Lấy tất cả các phiên bản phối khác của bản nhạc
        # Nếu đây là bản nhạc gốc (không có original_song), lấy tất cả các bản phiên bản của nó
        if not obj.original_song:
            versions = obj.versions.all()
        # Nếu đây là một bản phối, lấy tất cả các phiên bản khác của bản nhạc gốc
        else:
            versions = obj.original_song.versions.all()

        # Tạo một danh sách các dictionary chứa id và title của các phiên bản
        return [{'id': version.id, 'title': version.title} for version in versions]


# Serializer cho các phiên bản sheet
class SheetVersionSerializer(serializers.ModelSerializer):
    original_sheet = SheetSerializer(read_only=True)
    owner = UserSerializer(read_only=True)

    class Meta:
        model = SheetVersion
        fields = '__all__'


# Serializer cho Setlist (danh sách bài hát)
class SetlistSerializer(serializers.ModelSerializer):
    created_by = UserSerializer(read_only=True)

    class Meta:
        model = Setlist
        fields = '__all__'


# Serializer cho ghi chú chung
class CommonNoteSerializer(serializers.ModelSerializer):
    last_modified_by = UserSerializer(read_only=True)

    class Meta:
        model = CommonNote
        fields = '__all__'


# Serializer cho chi tiết bài hát trong Setlist
class SetlistItemSerializer(serializers.ModelSerializer):
    sheet_version = SheetVersionSerializer(read_only=True)
    common_note = CommonNoteSerializer(read_only=True)

    class Meta:
        model = SetlistItem
        fields = '__all__'

# Serializer cho SetlistAccess
class SetlistAccessSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    class Meta:
        model = SetlistAccess
        fields = ('id', 'user', 'access_level')

# Serializer để hiển thị chi tiết Setlist
class SetlistDetailSerializer(serializers.ModelSerializer):
    created_by = UserSerializer(read_only=True)
    items = SetlistItemSerializer(many=True, read_only=True)
    access = SetlistAccessSerializer(many=True, read_only=True)
    class Meta:
        model = Setlist
        fields = '__all__'


# Serializer cho ghi chú cá nhân
class PersonalNoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = PersonalNote
        fields = '__all__'


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    password2 = serializers.CharField(write_only=True, required=True)

    class Meta:
        model = User
        fields = ('id', 'username', 'password', 'password2')
        extra_kwargs = {
            'password': {'write_only': True}
        }

    def validate(self, data):
        if data['password'] != data['password2']:
            raise serializers.ValidationError({"password": "Mật khẩu không khớp."})
        return data

    def create(self, validated_data):
        user = User.objects.create_user( # THAY ĐỔI Ở ĐÂY
            username=validated_data['username'],
            password=validated_data['password']
        )
        return user
