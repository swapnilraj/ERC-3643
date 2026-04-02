// SPDX-License-Identifier: MIT
pragma solidity 0.8.17;

library FixMerkleVerifier {
    function verify(
        bytes32 root,
        bytes calldata pathCBOR,
        bytes calldata value,
        bytes32[] calldata proof,
        bool[] calldata directions
    ) internal pure returns (bool ok) {
        bytes32 node = keccak256(abi.encodePacked(pathCBOR, "=", value));
        uint256 len = proof.length;
        for (uint256 i = 0; i < len; i++) {
            bytes32 sib = proof[i];
            if (directions[i]) {
                node = keccak256(abi.encodePacked(sib, node));
            } else {
                node = keccak256(abi.encodePacked(node, sib));
            }
        }
        return node == root;
    }
}
