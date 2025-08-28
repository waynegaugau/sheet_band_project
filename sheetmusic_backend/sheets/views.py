# sheets/views.py
import os

from django.db import transaction
from rest_framework import viewsets, mixins, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticatedOrReadOnly, IsAuthenticated, AllowAny
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from .models import Sheet, SheetVersion, Setlist, SetlistItem, CommonNote, PersonalNote, Collection, SetlistAccess,  CollectionItem
from .serializers import (
    SheetSerializer, SheetVersionSerializer, SetlistSerializer,
    SetlistDetailSerializer, SetlistItemSerializer,
    CommonNoteSerializer, PersonalNoteSerializer, RegisterSerializer, CollectionSerializer, SetlistAccessSerializer
)
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from django.conf import settings
from django.http import HttpResponse, Http404
from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers import MyTokenObtainPairSerializer
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters


class MyTokenObtainPairView(TokenObtainPairView):
    serializer_class = MyTokenObtainPairSerializer

class CollectionViewSet(viewsets.ModelViewSet):
    queryset = Collection.objects.all()
    serializer_class = CollectionSerializer
    permission_classes = [AllowAny] # Thay đổi ở đây


class SheetViewSet(viewsets.ModelViewSet):
    queryset = Sheet.objects.all()
    serializer_class = SheetSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['collections__collection__id', 'collections__number'] # Lọc theo ID của collection

    search_fields = ['title'] # Tìm kiếm theo tiêu đề
    ordering_fields = ['title', 'collections__number'] # Sắp xếp theo tiêu đề hoặc số bài

    # API mới để trả về nội dung file MusicXML
    @action(detail=True, methods=['get'])
    def get_musicxml(self, request, pk=None):
        try:
            sheet = self.get_object()
            # Lấy đường dẫn file từ trường music_xml_url
            file_path = os.path.join(settings.BASE_DIR, sheet.music_xml_url.lstrip('/'))

            if not os.path.exists(file_path):
                raise Http404("File MusicXML không tồn tại.")

            with open(file_path, 'rb') as f:
                response = HttpResponse(f.read(), content_type='application/xml')
                response['Content-Disposition'] = f'inline; filename="{sheet.title}.musicxml"'
                return response
        except Sheet.DoesNotExist:
            raise Http404("Sheet nhạc không tồn tại.")



class SheetVersionViewSet(viewsets.ModelViewSet):
    queryset = SheetVersion.objects.all()
    serializer_class = SheetVersionSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=False, methods=['post'], url_path='create-from-original')
    def create_from_original(self, request):
        """
        API này cho phép người dùng tạo một SheetVersion mới từ một Sheet gốc.
        Frontend chỉ cần gửi original_sheet_id và transpose_steps.
        """
        original_sheet_id = request.data.get('original_sheet_id')
        transpose_steps = request.data.get('transpose_steps', 0)

        original_sheet = get_object_or_404(Sheet, pk=original_sheet_id)
        owner = self.request.user

        # Kiểm tra xem đã có phiên bản tương tự chưa
        version, created = SheetVersion.objects.get_or_create(
            original_sheet=original_sheet,
            owner=owner,
            transpose_steps=transpose_steps
        )
        if created:
            return Response(SheetVersionSerializer(version).data, status=status.HTTP_201_CREATED)
        else:
            return Response(SheetVersionSerializer(version).data, status=status.HTTP_200_OK)

class SetlistAccessViewSet(viewsets.ModelViewSet):
    queryset = SetlistAccess.objects.all()
    serializer_class = SetlistAccessSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        setlist = serializer.validated_data['setlist']
        if setlist.created_by != self.request.user:
            return Response({"detail": "Bạn không có quyền chia sẻ setlist này."}, status=status.HTTP_403_FORBIDDEN)
        serializer.save()

class SetlistViewSet(viewsets.ModelViewSet):
    queryset = Setlist.objects.all()
    serializer_class = SetlistDetailSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def get_queryset(self):
        user = self.request.user
        # Hiển thị setlist của người dùng và những setlist được chia sẻ
        my_setlists = Setlist.objects.filter(created_by=user)
        shared_setlists = Setlist.objects.filter(access__user=user)
        return (my_setlists | shared_setlists).distinct().order_by('-creation_date')

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def share(self, request, pk=None):
        setlist = self.get_object()
        if setlist.created_by != request.user:
            return Response({"detail": "Bạn không có quyền chia sẻ setlist này."}, status=status.HTTP_403_FORBIDDEN)

        user_to_share_id = request.data.get('user_id')
        access_level = request.data.get('access_level', 'view_only')

        user_to_share = get_object_or_404(User, pk=user_to_share_id)

        setlist_access, created = SetlistAccess.objects.get_or_create(
            setlist=setlist,
            user=user_to_share,
            defaults={'access_level': access_level}
        )
        if not created:
            setlist_access.access_level = access_level
            setlist_access.save()

        serializer = SetlistAccessSerializer(setlist_access)
        return Response(serializer.data)


class SetlistItemViewSet(viewsets.ModelViewSet):
    queryset = SetlistItem.objects.all()
    serializer_class = SetlistItemSerializer
    permission_classes = [IsAuthenticated]

    def create(self, request, *args, **kwargs):
        setlist_id = request.data.get('setlist_id')
        sheet_version_id = request.data.get('sheet_version_id')

        setlist = get_object_or_404(Setlist, pk=setlist_id, created_by=self.request.user)
        sheet_version = get_object_or_404(SheetVersion, pk=sheet_version_id)

        last_item = setlist.items.last()
        order = last_item.order + 1 if last_item else 1

        setlist_item = SetlistItem.objects.create(
            setlist=setlist,
            sheet_version=sheet_version,
            order=order
        )
        serializer = self.get_serializer(setlist_item)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['post'])
    def update_order(self, request):
        setlist_id = request.data.get('setlist_id')
        new_order_ids = request.data.get('new_order_ids')

        setlist = get_object_or_404(Setlist, pk=setlist_id, created_by=self.request.user)

        if not isinstance(new_order_ids, list):
            return Response({'error': 'new_order_ids must be a list of IDs.'}, status=status.HTTP_400_BAD_REQUEST)

        # Lấy tất cả các SetlistItem liên quan
        items_to_update = setlist.items.filter(pk__in=new_order_ids)

        if items_to_update.count() != len(new_order_ids):
            return Response({'error': 'Invalid item IDs provided.'}, status=status.HTTP_400_BAD_REQUEST)

        # Tạo một dictionary để dễ dàng truy cập item bằng ID
        item_map = {item.id: item for item in items_to_update}

        # BỌC TOÀN BỘ LOGIC TRONG MỘT GIAO DỊCH
        with transaction.atomic():
            # Bước 1: Đặt tất cả các order về một giá trị lớn tạm thời
            # Để giải phóng ràng buộc UNIQUE
            # Chúng ta sẽ sử dụng một giá trị order lớn hơn order lớn nhất hiện tại
            max_order = setlist.items.count() + 1
            for item in items_to_update:
                item.order = item.id + max_order

            SetlistItem.objects.bulk_update(items_to_update, ['order'])

            # Bước 2: Cập nhật order với các giá trị mới
            for index, item_id in enumerate(new_order_ids, start=1):
                item = item_map.get(item_id)
                if item:
                    item.order = index

            SetlistItem.objects.bulk_update(items_to_update, ['order'])

        return Response({'success': 'Order updated successfully.'}, status=status.HTTP_200_OK)


class CommonNoteViewSet(viewsets.ModelViewSet):
    queryset = CommonNote.objects.all()
    serializer_class = CommonNoteSerializer
    permission_classes = [IsAuthenticated]


class PersonalNoteViewSet(viewsets.ModelViewSet):
    queryset = PersonalNote.objects.all()
    serializer_class = PersonalNoteSerializer
    permission_classes = [IsAuthenticated]


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid(raise_exception=True):
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
