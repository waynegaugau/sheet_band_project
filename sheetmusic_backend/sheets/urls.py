# sheets/urls.py
from rest_framework.routers import DefaultRouter
from django.urls import path, include
from .views import (
    SheetViewSet, SheetVersionViewSet, SetlistViewSet,
    SetlistItemViewSet, CommonNoteViewSet, PersonalNoteViewSet, RegisterView, CollectionViewSet, MyTokenObtainPairView,
    SetlistAccessViewSet
)
from django.conf.urls.static import static
from django.conf import settings
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

router = DefaultRouter()
router.register(r'sheets', SheetViewSet)
router.register(r'sheet-versions', SheetVersionViewSet)
router.register(r'setlists', SetlistViewSet)
router.register(r'setlist-items', SetlistItemViewSet)
router.register(r'common-notes', CommonNoteViewSet)
router.register(r'personal-notes', PersonalNoteViewSet)
router.register(r'collections', CollectionViewSet)
router.register(r'setlist-access', SetlistAccessViewSet)


urlpatterns = [
    path('', include(router.urls)),
    path('register/', RegisterView.as_view(), name='register'),
    path('api/token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/token/', MyTokenObtainPairView.as_view(), name='token_obtain_pair'),

] + static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)