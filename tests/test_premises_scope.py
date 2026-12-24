import json
from pathlib import Path
import unittest

from jsonschema import Draft202012Validator


class PremisesScope(unittest.TestCase):
    def setUp(self):
        path = Path(__file__).resolve().parents[1] / "leaseforms/schemas/crelease.schema.json"
        schema = json.loads(path.read_text(encoding="utf-8"))
        Draft202012Validator.check_schema(schema)
        self.validator = Draft202012Validator({
            "$defs": schema["$defs"], "$ref": "#/$defs/premises"
        })

    def test_one_lease_spans_whole_and_partial_buildings(self):
        buildings = [
            {"buildingId": "a", "multiTenant": False, "spaces": [
                {"spaceId": "a1", "extent": "whole-building", "description": "Warehouse A"}]},
            {"buildingId": "b", "multiTenant": True, "spaces": [
                {"spaceId": "b1", "extent": "part-of-building", "description": "Suite 7"},
                {"spaceId": "b2", "extent": "part-of-building", "description": "Storage 2"}]}
        ]
        lease = {"id": "leased", "propertyScopes": [
            {"propertyId": "park", "multiTenant": True, "multiplePremises": True,
             "buildings": buildings, "outdoorAreas": ["Yard 3"]}
        ]}
        self.validator.validate(lease)
        buildings[0]["spaces"].append(buildings[1]["spaces"][0])
        self.assertFalse(self.validator.is_valid(lease))

    def test_existing_lease_and_outdoor_only_site(self):
        self.validator.validate({"id": "existing", "multiTenant": False})
        self.validator.validate({"id": "yard", "propertyScopes": [
            {"propertyId": "lot", "outdoorAreas": ["North yard"]}]})
