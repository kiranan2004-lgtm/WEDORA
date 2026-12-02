from io import BytesIO
import tempfile

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.urls import reverse
from PIL import Image

from authen.models import ProImage
from connections.models import BlockedUser, Interest, PartnerPreFerences, Report
from user_profile.models import MatrimonialProfile


User = get_user_model()


class WedoraWorkflowIntegrationTests(TestCase):
    def setUp(self):
        self.user_data = {
            'first_name': 'Aarav',
            'last_name': 'Sharma',
            'username': 'aarav_sharma',
            'email': 'aarav@example.com',
            'phone': '9876543210',
            'gender': 'Male',
            'dob': '1996-05-14',
            'password1': 'WedoraPass123!',
            'password2': 'WedoraPass123!',
        }

    def test_wedora_branding_on_public_and_admin_pages(self):
        for route_name in ('login', 'register', 'about', 'forgot_password'):
            response = self.client.get(reverse(route_name))
            self.assertEqual(response.status_code, 200)
            self.assertContains(response, 'WEDORA')
            self.assertNotContains(response, 'PromiseLane')

        admin_login = self.client.get(reverse('admin:login'))
        self.assertEqual(admin_login.status_code, 200)
        self.assertContains(admin_login, 'WEDORA')

    def test_registration_login_invalid_login_and_logout(self):
        # Register
        response = self.client.post(reverse('register'), self.user_data)
        self.assertRedirects(response, reverse('login'), fetch_redirect_response=False)
        user = User.objects.get(username='aarav_sharma')
        self.assertTrue(ProImage.objects.filter(user=user).exists())

        # Reject invalid login
        bad_login = self.client.post(reverse('login'), {
            'username': 'aarav_sharma',
            'password': 'WrongPassword!',
        })
        self.assertEqual(bad_login.status_code, 200)
        self.assertFalse(bad_login.wsgi_request.user.is_authenticated)

        # Valid login
        good_login = self.client.post(reverse('login'), {
            'username': 'aarav_sharma',
            'password': 'WedoraPass123!',
        })
        self.assertRedirects(good_login, reverse('profile'), fetch_redirect_response=False)

        # Logout
        logout_resp = self.client.get(reverse('logout'))
        self.assertRedirects(logout_resp, reverse('login'), fetch_redirect_response=False)

    def test_profile_creation_editing_and_photo_upload(self):
        user = User.objects.create_user(
            username='meera_patel',
            first_name='Meera',
            last_name='Patel',
            email='meera@example.com',
            gender='Female',
            dob='1997-08-20',
            password='WedoraPass123!',
        )
        ProImage.objects.create(user=user)
        self.client.force_login(user)

        # Create matchmaking profile
        create_resp = self.client.post(reverse('create_profile'), {
            'religion': 'Hindu',
            'caste': 'Patel',
            'height': '5ft 5in',
            'marital_status': 'Single',
            'education': 'MBA',
            'occupation': 'Product Manager',
            'annual_income': '18 LPA',
            'city': 'Pune',
            'state': 'Maharashtra',
            'about': 'Family-oriented and career-driven.',
            'is_active': True,
        })
        self.assertRedirects(create_resp, reverse('profile'), fetch_redirect_response=False)
        profile = MatrimonialProfile.objects.get(user=user)
        self.assertEqual(profile.city, 'Pune')

        # Edit matchmaking profile
        update_resp = self.client.post(reverse('update_user_profile'), {
            'religion': 'Hindu',
            'caste': 'Patel',
            'height': '5ft 5in',
            'marital_status': 'Single',
            'education': 'MBA',
            'occupation': 'Senior PM',
            'annual_income': '22 LPA',
            'city': 'Mumbai',
            'state': 'Maharashtra',
            'about': 'Updated bio.',
            'is_active': True,
        })
        self.assertRedirects(update_resp, reverse('home'), fetch_redirect_response=False)
        profile.refresh_from_db()
        self.assertEqual(profile.city, 'Mumbai')
        self.assertEqual(profile.occupation, 'Senior PM')

        # Upload profile photo
        img_io = BytesIO()
        Image.new('RGB', (20, 20), color='crimson').save(img_io, format='PNG')
        upload = SimpleUploadedFile('meera.png', img_io.getvalue(), content_type='image/png')
        with tempfile.TemporaryDirectory() as tmp_media:
            with override_settings(MEDIA_ROOT=tmp_media):
                photo_resp = self.client.post(reverse('update_profile'), {
                    'first_name': 'Meera',
                    'last_name': 'Patel',
                    'username': 'meera_patel',
                    'email': 'meera@example.com',
                    'phone': '9988776655',
                    'gender': 'Female',
                    'dob': '1997-08-20',
                    'Proimage': upload,
                })
                self.assertRedirects(photo_resp, reverse('profile'), fetch_redirect_response=False)
        pro_img = ProImage.objects.get(user=user)
        self.assertIn('meera', pro_img.Proimage.name)

    def test_search_filters_interests_block_report_and_preferences(self):
        viewer = User.objects.create_user(
            username='viewer_user',
            first_name='Rohan',
            gender='Male',
            dob='1994-03-10',
            password='WedoraPass123!',
        )
        ProImage.objects.create(user=viewer)

        candidate = User.objects.create_user(
            username='ananya_k',
            first_name='Ananya',
            last_name='Kapoor',
            gender='Female',
            dob='1996-07-15',
            password='WedoraPass123!',
        )
        ProImage.objects.create(user=candidate)
        cand_profile = MatrimonialProfile.objects.create(
            user=candidate,
            religion='Hindu',
            height='5ft 4in',
            marital_status='Single',
            education='B.Tech',
            occupation='Architect',
            city='Bengaluru',
            state='Karnataka',
            about='Loves design and music.',
            is_active=True,
        )

        other = User.objects.create_user(
            username='other_user',
            first_name='Kabir',
            gender='Male',
            dob='1992-01-01',
            password='WedoraPass123!',
        )
        ProImage.objects.create(user=other)
        MatrimonialProfile.objects.create(
            user=other,
            religion='Christian',
            marital_status='Divorced',
            education='M.Sc',
            occupation='Analyst',
            city='Chennai',
            state='Tamil Nadu',
            is_active=True,
        )

        self.client.force_login(viewer)

        # Multi-filter browse
        filtered = self.client.get(reverse('browse_profiles'), {
            'search': 'Ananya',
            'gender': 'Female',
            'religion': 'Hindu',
            'city': 'Bengaluru',
            'marital_status': 'Single',
        })
        self.assertContains(filtered, 'Ananya Kapoor')
        self.assertNotContains(filtered, 'Kabir')

        # View profile detail
        detail = self.client.get(reverse('profile_detail', args=[cand_profile.id]))
        self.assertEqual(detail.status_code, 200)
        self.assertContains(detail, 'Architect')

        # Send interest
        send_resp = self.client.post(reverse('send_interest', args=[cand_profile.id]))
        self.assertRedirects(send_resp, reverse('profile_detail', args=[cand_profile.id]), fetch_redirect_response=False)
        interest = Interest.objects.get(sender=viewer, receiver=candidate)
        self.assertEqual(interest.status, 'Pending')

        sent_page = self.client.get(reverse('sent_interests'))
        self.assertContains(sent_page, 'Ananya Kapoor')

        # Candidate accepts interest
        self.client.force_login(candidate)
        rec_page = self.client.get(reverse('received_interests'))
        self.assertContains(rec_page, 'Rohan')
        accept_resp = self.client.post(reverse('respond_interests', args=[interest.id]), {'action': 'accept'})
        self.assertRedirects(accept_resp, reverse('received_interests'), fetch_redirect_response=False)
        interest.refresh_from_db()
        self.assertEqual(interest.status, 'Accepted')

        # Viewer sets partner preferences & checks matches
        self.client.force_login(viewer)
        pref_resp = self.client.post(reverse('partner_preferences'), {
            'min_age': 24,
            'max_age': 35,
            'preferred_gender': 'Female',
            'religion': 'Hindu',
            'marital_status': 'Single',
            'city': 'Bengaluru',
        })
        self.assertRedirects(pref_resp, reverse('matches'), fetch_redirect_response=False)
        matches_resp = self.client.get(reverse('matches'))
        self.assertContains(matches_resp, 'Ananya Kapoor')

        # Report profile
        report_resp = self.client.post(reverse('report_profile', args=[cand_profile.id]), {
            'reason': 'Other',
            'description': 'Test moderation report.',
        })
        self.assertRedirects(report_resp, reverse('profile_detail', args=[cand_profile.id]), fetch_redirect_response=False)
        self.assertTrue(Report.objects.filter(reporter=viewer, reported_user=candidate).exists())

        # Block and unblock
        block_resp = self.client.post(reverse('block_user', args=[candidate.id]))
        self.assertRedirects(block_resp, reverse('browse_profiles'), fetch_redirect_response=False)
        blocked_entry = BlockedUser.objects.get(blocker=viewer, blocked=candidate)
        blocked_page = self.client.get(reverse('blocked_users'))
        self.assertContains(blocked_page, 'Ananya Kapoor')

        unblock_resp = self.client.post(reverse('unblock_user', args=[blocked_entry.id]))
        self.assertRedirects(unblock_resp, reverse('blocked_users'), fetch_redirect_response=False)
        self.assertFalse(BlockedUser.objects.filter(id=blocked_entry.id).exists())

    def test_protected_routes_and_admin_access(self):
        # Anonymous users cannot access protected views
        for url in (
            reverse('home'),
            reverse('profile'),
            reverse('browse_profiles'),
            reverse('received_interests'),
            reverse('sent_interests'),
            reverse('partner_preferences'),
            reverse('matches'),
            reverse('blocked_users'),
        ):
            resp = self.client.get(url)
            self.assertEqual(resp.status_code, 302)
            self.assertIn(reverse('login'), resp.url)

        # Normal user cannot access Django admin
        regular = User.objects.create_user(username='regular_user', password='WedoraPass123!')
        self.client.force_login(regular)
        admin_resp = self.client.get(reverse('admin:index'))
        self.assertEqual(admin_resp.status_code, 302)
        self.assertIn(reverse('admin:login'), admin_resp.url)

        # Staff user can access WEDORA admin
        staff = User.objects.create_superuser(
            username='wedora_admin',
            email='admin@wedora.example',
            password='AdminPass123!',
        )
        self.client.force_login(staff)
        staff_admin = self.client.get(reverse('admin:index'))
        self.assertEqual(staff_admin.status_code, 200)
        self.assertContains(staff_admin, 'WEDORA Administration')
