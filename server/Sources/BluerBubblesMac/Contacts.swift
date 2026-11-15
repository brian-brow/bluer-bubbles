import Contacts
import Foundation

struct ContactsReader: Sendable {
    func load() async throws -> (contacts: [MacContact], identifiers: [MacContactIdentifier]) {
        let store = CNContactStore()

        if CNContactStore.authorizationStatus(for: .contacts) == .notDetermined {
            _ = try await store.requestAccess(for: .contacts)
        }

        let keys = [
            CNContactGivenNameKey,
            CNContactFamilyNameKey,
            CNContactOrganizationNameKey,
            CNContactPhoneNumbersKey,
            CNContactEmailAddressesKey,
        ] as [CNKeyDescriptor]

        var contacts: [MacContact] = []
        var identifiers: [MacContactIdentifier] = []

        try store.enumerateContacts(with: CNContactFetchRequest(keysToFetch: keys)) { contact, _ in
            let id = stableId(contact.identifier)

            contacts.append(
                MacContact(
                    id: id,
                    firstName: nonEmpty(contact.givenName),
                    lastName: nonEmpty(contact.familyName),
                    organization: nonEmpty(contact.organizationName)
                )
            )

            for phone in contact.phoneNumbers {
                identifiers.append(
                    MacContactIdentifier(
                        contactId: id,
                        value: phone.value.stringValue,
                        identifierType: "phone"
                    )
                )
            }

            for email in contact.emailAddresses {
                identifiers.append(
                    MacContactIdentifier(
                        contactId: id,
                        value: (email.value as String).lowercased(),
                        identifierType: "email"
                    )
                )
            }
        }

        return (contacts, identifiers)
    }

    private func stableId(_ identifier: String) -> Int64 {
        var hash: UInt64 = 0xcbf29ce484222325
        for byte in identifier.utf8 {
            hash = (hash ^ UInt64(byte)) &* 0x100000001b3
        }
        return Int64(bitPattern: hash & UInt64(Int64.max))
    }

    private func nonEmpty(_ value: String) -> String? {
        value.isEmpty ? nil : value
    }
}
