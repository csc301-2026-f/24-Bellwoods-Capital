"""Database-free checks of the real handler body, with Django boundaries mocked.

Run: python -m unittest discover -s notifications -p test_buddy_payload_isolated.py
These supplement, rather than replace, the Django API integration test.
"""
import ast
from pathlib import Path
from types import SimpleNamespace
import unittest
from unittest.mock import Mock


def load_function(relative_path, name, namespace):
    path = Path(__file__).resolve().parents[1] / relative_path
    tree = ast.parse(path.read_text(encoding="utf-8"))
    function = next(node for node in tree.body
                    if isinstance(node, ast.FunctionDef) and node.name == name)
    function.decorator_list = []
    exec(compile(ast.Module(body=[function], type_ignores=[]), str(path), "exec"), namespace)
    return namespace[name]


class BuddyPayloadTests(unittest.TestCase):
    def setUp(self):
        self.sender = SimpleNamespace(username="alice", buddy=Mock())
        self.sender.buddy.all.return_value = []
        self.recipient = SimpleNamespace(username="bob")
        self.users = Mock()
        self.users.objects.get.side_effect = lambda username: {
            "alice": self.sender, "bob": self.recipient,
        }[username]
        self.users.objects.filter.return_value.count.return_value = 1
        self.requests = Mock()
        self.requests.objects.filter.return_value = []
        self.push = Mock()
        self.handler = load_function("users/views.py", "send_buddy_request", {
            "User": self.users, "Buddy_Request": self.requests,
            "send_push_to_user": self.push, "Response": lambda data: data,
        })

    def send(self, target="bob"):
        return self.handler(SimpleNamespace(data={"from": "alice", "to": target}))

    def test_new_request_keeps_message_and_adds_navigation_type(self):
        self.assertEqual(self.send(), {"response": "Buddy request sent!"})
        self.requests.return_value.save.assert_called_once_with()
        self.push.assert_called_once_with(
            self.recipient, None, "You got a buddy request from alice!",
            data={"type": "buddy_request"},
        )

    def test_existing_request_does_not_send_another_push(self):
        self.requests.objects.filter.return_value = [object()]
        self.assertEqual(self.send(), {"response": "Buddy request already sent!"})
        self.push.assert_not_called()
        self.requests.assert_not_called()

    def test_self_request_does_not_send_push(self):
        self.assertEqual(self.send("alice"), {"response": "Same User"})
        self.push.assert_not_called()

    def test_push_helper_forwards_type_to_each_active_device(self):
        tokens = Mock()
        tokens.objects.filter.return_value.order_by.return_value.values_list.return_value = [
            "ExpoPushToken[first]", "ExpoPushToken[second]",
        ]
        send = Mock(return_value={"accepted": True})
        helper = load_function("notifications/expo.py", "send_push_to_user", {
            "PushToken": tokens, "send_push_message": send,
        })
        result = helper(self.recipient, None, "Buddy request", data={"type": "buddy_request"})
        tokens.objects.filter.assert_called_once_with(user=self.recipient, active=True)
        self.assertEqual(result["accepted"], 2)
        self.assertEqual(send.call_count, 2)
        for call in send.call_args_list:
            self.assertEqual(call.kwargs["data"], {"type": "buddy_request"})
